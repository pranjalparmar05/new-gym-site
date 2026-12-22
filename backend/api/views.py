from datetime import timedelta
import json
import logging
import secrets
import urllib.error
import urllib.request

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.hashers import check_password, make_password
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import EmailMessage
from django.core.validators import validate_email
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import status, viewsets
from rest_framework.authentication import TokenAuthentication
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action, api_view
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from .models import (
    Booking,
    Comment,
    GymClass,
    Like,
    MembershipPlan,
    Post,
    RegistrationOTP,
    Trainer,
    TrainerBooking,
    UserProfile,
    UserSubscription,
)
from .serializers import (
    BookingSerializer,
    CommentSerializer,
    GymClassSerializer,
    MembershipPlanSerializer,
    PostSerializer,
    RegisterSerializer,
    TrainerBookingSerializer,
    TrainerSerializer,
    UserProfileSerializer,
    UserSubscriptionSerializer,
)

logger = logging.getLogger(__name__)


class EmailDeliveryError(RuntimeError):
  pass


def _extract_http_error_detail(exc):
  try:
    raw = exc.read().decode('utf-8', errors='replace')
  except Exception:
    raw = ''
  if raw:
    try:
      parsed = json.loads(raw)
      if isinstance(parsed, dict):
        return str(parsed.get('message') or parsed.get('error') or raw)
    except ValueError:
      return raw
  return str(exc)


def _format_from_header(from_email):
  cleaned = (from_email or '').strip()
  if '<' in cleaned and '>' in cleaned:
    return cleaned
  return f'Bhavnagar Fitness Factory <{cleaned}>'


def _extract_email_address(from_email):
  cleaned = (from_email or '').strip()
  if '<' in cleaned and '>' in cleaned:
    return cleaned.split('<', 1)[1].split('>', 1)[0].strip()
  return cleaned


def _is_email_configured():
  if getattr(settings, 'BREVO_API_KEY', '') or getattr(settings, 'RESEND_API_KEY', ''):
    return True
  mailer_cfg = settings.MAILERS.get('default', {})
  mailer_backend = mailer_cfg.get('BACKEND', '')
  has_smtp_host = bool(mailer_cfg.get('OPTIONS', {}).get('host'))
  if mailer_backend == 'django.core.mail.backends.smtp.EmailBackend':
    return has_smtp_host
  return (
      settings.DEBUG
      or mailer_backend == 'django.core.mail.backends.locmem.EmailBackend'
  )


def _send_app_email(to_email, subject, body):
  brevo_key = getattr(settings, 'BREVO_API_KEY', '')
  resend_key = getattr(settings, 'RESEND_API_KEY', '')
  from_email = settings.DEFAULT_FROM_EMAIL

  if brevo_key:
    sender_email = _extract_email_address(from_email)
    payload = json.dumps({
        'sender': {'name': 'Bhavnagar Fitness Factory', 'email': sender_email},
        'to': [{'email': to_email}],
        'subject': subject,
        'textContent': body,
    }).encode('utf-8')
    req = urllib.request.Request(
        'https://api.brevo.com/v3/smtp/email',
        data=payload,
        headers={
            'api-key': brevo_key,
            'content-type': 'application/json',
            'accept': 'application/json',
        },
        method='POST',
    )
    try:
      with urllib.request.urlopen(req, timeout=15) as resp:
        if resp.status >= 400:
          raise EmailDeliveryError(f'Brevo API error: HTTP {resp.status}')
    except urllib.error.HTTPError as exc:
      detail = _extract_http_error_detail(exc)
      raise EmailDeliveryError(f'Brevo rejected email ({exc.code}): {detail}') from exc
    return

  if resend_key:
    resend_from = getattr(settings, 'RESEND_FROM_EMAIL', '') or 'onboarding@resend.dev'
    payload = json.dumps({
        'from': _format_from_header(resend_from),
        'to': [to_email],
        'subject': subject,
        'text': body,
    }).encode('utf-8')
    req = urllib.request.Request(
        'https://api.resend.com/emails',
        data=payload,
        headers={
            'Authorization': f'Bearer {resend_key}',
            'Content-Type': 'application/json',
            'User-Agent': 'gym-backend/1.0',
        },
        method='POST',
    )
    try:
      with urllib.request.urlopen(req, timeout=15) as resp:
        if resp.status >= 400:
          raise EmailDeliveryError(f'Resend API error: HTTP {resp.status}')
    except urllib.error.HTTPError as exc:
      detail = _extract_http_error_detail(exc)
      lowered = detail.lower()
      if 'only send testing emails to your own email address' in lowered:
        raise EmailDeliveryError(
            'Resend free testing mode can only send emails to your own Resend '
            'account email. Verify a domain in Resend or use BREVO_API_KEY to '
            'send OTP emails to any user.'
        ) from exc
      raise EmailDeliveryError(f'Resend rejected email ({exc.code}): {detail}') from exc
    return

  EmailMessage(
      subject=subject,
      body=body,
      from_email=from_email,
      to=[to_email],
  ).send()


def _validate_registration_fields(username, email, password):
  if not username or not email or not password:
    return 'Username, email, and password are required.'
  try:
    validate_email(email)
  except DjangoValidationError:
    return 'Please enter a valid email address.'
  if User.objects.filter(username__iexact=username).exists():
    return 'Username is already taken.'
  if User.objects.filter(email__iexact=email).exists():
    return 'An account with this email already exists.'
  try:
    validate_password(password)
  except DjangoValidationError as exc:
    return exc.messages[0]
  return None


@api_view(['POST'])
def send_registration_otp(request):
  username = (request.data.get('username') or '').strip()
  email = (request.data.get('email') or '').strip().lower()
  password = request.data.get('password') or ''

  validation_error = _validate_registration_fields(username, email, password)
  if validation_error:
    return Response(
        {'error': validation_error},
        status=status.HTTP_400_BAD_REQUEST,
    )

  if not _is_email_configured():
    return Response(
        {
            'error': (
                'OTP email service is not configured on the server yet. '
                'Set BREVO_API_KEY or RESEND_API_KEY on Render.'
            )
        },
        status=status.HTTP_503_SERVICE_UNAVAILABLE,
    )

  otp = f'{secrets.randbelow(1000000):06d}'
  RegistrationOTP.objects.filter(email__iexact=email).delete()
  otp_record = RegistrationOTP.objects.create(
      email=email,
      username=username,
      otp_hash=make_password(otp),
      expires_at=timezone.now() + timedelta(minutes=10),
  )

  try:
    _send_app_email(
        email,
        'Your Registration OTP - Bhavnagar Fitness Factory',
        (
            f'Hi {username},\n\n'
            f'Your registration verification OTP is: {otp}\n\n'
            'This code expires in 10 minutes. '
            'If you did not request this, you can safely ignore this email.'
        ),
    )
  except EmailDeliveryError as exc:
    logger.warning('OTP email delivery rejected: %s', exc)
    otp_record.delete()
    return Response(
        {'error': str(exc)},
        status=status.HTTP_502_BAD_GATEWAY,
    )
  except Exception:
    logger.exception('Unexpected error while sending registration OTP email')
    otp_record.delete()
    return Response(
        {'error': 'Failed to send OTP email. Please try again later.'},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )

  return Response(
      {'message': 'Verification OTP sent to your email.'},
      status=status.HTTP_200_OK,
  )


def _complete_otp_registration(data):
  username = (data.get('username') or '').strip()
  email = (data.get('email') or '').strip().lower()
  password = data.get('password') or ''
  otp = (data.get('otp') or '').strip()

  if not otp:
    return Response(
        {'error': 'Please enter the 6-digit OTP sent to your email.'},
        status=status.HTTP_400_BAD_REQUEST,
    )

  validation_error = _validate_registration_fields(username, email, password)
  if validation_error:
    return Response(
        {'error': validation_error},
        status=status.HTTP_400_BAD_REQUEST,
    )

  otp_record = (
      RegistrationOTP.objects.filter(email__iexact=email, username=username)
      .order_by('-created_at')
      .first()
  )
  if not otp_record or otp_record.expires_at <= timezone.now():
    return Response(
        {'error': 'OTP expired or not found. Please request a new OTP.'},
        status=status.HTTP_400_BAD_REQUEST,
    )

  if otp_record.attempts >= 5:
    return Response(
        {'error': 'Too many invalid attempts. Please request a new OTP.'},
        status=status.HTTP_400_BAD_REQUEST,
    )

  if not check_password(otp, otp_record.otp_hash):
    otp_record.attempts += 1
    otp_record.save(update_fields=['attempts'])
    return Response(
        {'error': 'Invalid OTP. Please check the code and try again.'},
        status=status.HTTP_400_BAD_REQUEST,
    )

  serializer = RegisterSerializer(
      data={'username': username, 'email': email, 'password': password}
  )
  if serializer.is_valid():
    user = serializer.save()
    UserProfile.objects.get_or_create(user=user)
    RegistrationOTP.objects.filter(email__iexact=email).delete()
    token, _ = Token.objects.get_or_create(user=user)
    return Response(
        {
            'message': 'User registered successfully',
            'token': token.key,
            'username': user.username,
        },
        status=status.HTTP_201_CREATED,
    )
  return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
def verify_registration_otp(request):
  return _complete_otp_registration(request.data)


@api_view(['POST'])
def register_user(request):
  return _complete_otp_registration(request.data)


def _authenticate_identifier(request, identifier, password):
  if not identifier or not password:
    return None

  user = authenticate(request, username=identifier, password=password)
  if user is not None:
    return user

  for candidate in User.objects.filter(username__iexact=identifier):
    user = authenticate(request, username=candidate.username, password=password)
    if user is not None:
      return user

  if '@' in identifier:
    for candidate in User.objects.filter(email__iexact=identifier):
      user = authenticate(request, username=candidate.username, password=password)
      if user is not None:
        return user

  return None


@api_view(['POST'])
def login_user(request):
  identifier = (request.data.get('username') or '').strip()
  password = request.data.get('password') or ''
  user = _authenticate_identifier(request, identifier, password)

  if user is not None:
    token, _ = Token.objects.get_or_create(user=user)
    return Response(
        {
            'message': 'Login successful',
            'token': token.key,
            'username': user.username,
        },
        status=status.HTTP_200_OK,
    )

  return Response(
      {'error': 'Invalid username or password'},
      status=status.HTTP_401_UNAUTHORIZED,
  )


def _resolve_frontend_base_url(request):
  origin = (request.headers.get('Origin') or '').rstrip('/')
  if origin and (
      origin in settings.CORS_ALLOWED_ORIGINS
      or origin.endswith('.vercel.app')
  ):
    return origin
  frontend_env = getattr(settings, 'FRONTEND_URL', '')
  for raw_url in frontend_env.split(','):
    cleaned = raw_url.strip().rstrip('/')
    if cleaned.startswith(('http://', 'https://')):
      return cleaned
  return 'https://new-gym-site.vercel.app'


@api_view(['POST'])
def request_password_reset(request):
  email = (request.data.get('email') or '').strip()
  if not email:
    return Response(
        {'error': 'Please enter your email address.'},
        status=status.HTTP_400_BAD_REQUEST,
    )

  if not _is_email_configured():
    return Response(
        {
            'error': (
                'Password reset email is not configured on the server yet. '
                'Set BREVO_API_KEY or RESEND_API_KEY on Render.'
            )
        },
        status=status.HTTP_503_SERVICE_UNAVAILABLE,
    )

  users = User.objects.filter(email__iexact=email, is_active=True)
  frontend_base = _resolve_frontend_base_url(request)

  for user in users:
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    reset_link = f"{frontend_base}/?reset_uid={uid}&reset_token={token}"
    message_body = (
        f"Hi {user.username},\n\n"
        "We received a request to reset your Bhavnagar Fitness Factory account password.\n"
        f"Click the link below to choose a new password:\n\n{reset_link}\n\n"
        "If you did not request this, you can safely ignore this email."
    )
    try:
      _send_app_email(
          user.email,
          'Reset Your Password - Bhavnagar Fitness Factory',
          message_body,
      )
    except EmailDeliveryError as exc:
      logger.warning('Password reset email delivery rejected: %s', exc)
      return Response(
          {'error': str(exc)},
          status=status.HTTP_502_BAD_GATEWAY,
      )
    except Exception:
      logger.exception('Unexpected error while sending password reset email')
      return Response(
          {'error': 'Failed to send reset email. Please try again later.'},
          status=status.HTTP_500_INTERNAL_SERVER_ERROR,
      )

  return Response(
      {
          'message': (
              'If an account with that email exists, a password reset link '
              'has been sent.'
          )
      },
      status=status.HTTP_200_OK,
  )


@api_view(['POST'])
def confirm_password_reset(request):
  uid = (request.data.get('uid') or '').strip()
  token = (request.data.get('token') or '').strip()
  new_password = request.data.get('new_password') or ''

  if not uid or not token or not new_password:
    return Response(
        {'error': 'Reset link and new password are required.'},
        status=status.HTTP_400_BAD_REQUEST,
    )

  try:
    user_id = force_str(urlsafe_base64_decode(uid))
    user = User.objects.get(pk=user_id, is_active=True)
  except (TypeError, ValueError, OverflowError, User.DoesNotExist):
    return Response(
        {'error': 'Invalid or expired reset link.'},
        status=status.HTTP_400_BAD_REQUEST,
    )

  if not default_token_generator.check_token(user, token):
    return Response(
        {'error': 'Invalid or expired reset link.'},
        status=status.HTTP_400_BAD_REQUEST,
    )

  try:
    validate_password(new_password, user)
  except DjangoValidationError as exc:
    return Response(
        {'error': exc.messages[0]},
        status=status.HTTP_400_BAD_REQUEST,
    )

  user.set_password(new_password)
  user.save()
  Token.objects.filter(user=user).delete()

  return Response(
      {'message': 'Password reset successful. You can now log in.'},
      status=status.HTTP_200_OK,
  )


@api_view(['GET'])
def gym_stats(key_request, format=None):
  return Response({
      'trainers_count': Trainer.objects.count(),
      'classes_count': GymClass.objects.count(),
      'plans_count': MembershipPlan.objects.count(),
  })


class BookingViewSet(viewsets.ModelViewSet):
  queryset = Booking.objects.all().order_by('-created_at')
  serializer_class = BookingSerializer


class GymClassViewSet(viewsets.ModelViewSet):
  queryset = GymClass.objects.all()
  serializer_class = GymClassSerializer

  def get_queryset(self):
    queryset = super().get_queryset()
    category = self.request.query_params.get('category')
    if category and category != 'All':
      queryset = queryset.filter(category__iexact=category)
    return queryset


class MembershipPlanViewSet(viewsets.ModelViewSet):
  queryset = MembershipPlan.objects.all()
  serializer_class = MembershipPlanSerializer


class TrainerViewSet(viewsets.ModelViewSet):
  queryset = Trainer.objects.all()
  serializer_class = TrainerSerializer


class TrainerBookingViewSet(viewsets.ModelViewSet):
  queryset = TrainerBooking.objects.all().order_by('-created_at')
  serializer_class = TrainerBookingSerializer
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def perform_create(self, serializer):
    trainer = serializer.validated_data.get('trainer')
    session_date = serializer.validated_data.get('session_date')
    session_time = serializer.validated_data.get('session_time')

    is_booked = TrainerBooking.objects.filter(
        trainer=trainer, session_date=session_date, session_time=session_time
    ).exists()

    if is_booked:
      raise ValidationError(
          'Trainer not available at this date and time. Please choose another'
          ' slot.'
      )

    serializer.save(user=self.request.user)


class UserSubscriptionViewSet(viewsets.ModelViewSet):
  queryset = UserSubscription.objects.all().order_by('-created_at')
  serializer_class = UserSubscriptionSerializer
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticated]

  def perform_create(self, serializer):
    user = self.request.user
    now = timezone.now()
    already_subscribed = UserSubscription.objects.filter(
        user=user, created_at__year=now.year, created_at__month=now.month
    ).exists()

    if already_subscribed:
      raise ValidationError('You have already active subscription for this month.')

    serializer.save(user=user)


class UserProfileViewSet(viewsets.ModelViewSet):
  queryset = UserProfile.objects.all()
  serializer_class = UserProfileSerializer
  authentication_classes = [TokenAuthentication]
  permission_classes = [IsAuthenticatedOrReadOnly]

  def get_object(self):
    lookup_val = self.kwargs.get('pk')
    if lookup_val == 'me':
      profile, created = UserProfile.objects.get_or_create(user=self.request.user)
      return profile
    return super().get_object()

  @action(detail=False, methods=['get'])
  def search(self, request):
    query = request.query_params.get('q', '')
    if query:
      profiles = UserProfile.objects.filter(user__username__icontains=query)
    else:
      profiles = UserProfile.objects.none()

    serializer = self.get_serializer(profiles, many=True)
    return Response(serializer.data)


class PostViewSet(viewsets.ModelViewSet):
    queryset = Post.objects.select_related('user', 'user__profile').order_by('-created_at')
    serializer_class = PostSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticatedOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        queryset = Post.objects.select_related('user', 'user__profile').order_by('-created_at')
        username = self.request.query_params.get('username', None)
        if username:
            queryset = queryset.filter(user__username=username)
        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def perform_destroy(self, instance):
        if instance.user != self.request.user:
            raise ValidationError("You can only delete your own posts.")
        instance.delete()

    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        post = self.get_object()
        user = request.user
        existing_like = Like.objects.filter(post=post, user=user).first()

        if existing_like:
            existing_like.delete()
            return Response({'status': 'unliked', 'likes_count': post.likes_count})
        else:
            Like.objects.create(post=post, user=user)
            return Response({'status': 'liked', 'likes_count': post.likes_count})

    @action(detail=True, methods=['post'])
    def comment(self, request, pk=None):
        post = self.get_object()
        text = request.data.get('text')
        if not text:
            return Response({'error': 'Comment text cannot be empty'}, status=400)

        comment = Comment.objects.create(post=post, user=request.user, text=text)
        serializer = CommentSerializer(comment)
        return Response(serializer.data, status=201)
from .models import Follow # Ensure Follow is imported

from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

class UserProfileViewSet(viewsets.ModelViewSet):
    queryset = UserProfile.objects.all()
    serializer_class = UserProfileSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticatedOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self):
        lookup_val = self.kwargs.get('pk')
        if lookup_val == 'me':
            profile, created = UserProfile.objects.get_or_create(user=self.request.user)
            return profile
        return super().get_object()

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    # Search endpoint: /api/profiles/search/?q=username
    @action(detail=False, methods=['get'])
    def search(self, request):
        query = request.query_params.get('q', '')
        if query:
            profiles = UserProfile.objects.filter(user__username__icontains=query)
        else:
            profiles = UserProfile.objects.none()

        serializer = self.get_serializer(profiles, many=True, context={'request': request})
        return Response(serializer.data)

    # Follow / Unfollow endpoint: POST /api/profiles/{id}/follow/
    @action(detail=True, methods=['post'])
    def follow(self, request, pk=None):
        profile_to_follow = self.get_object()
        target_user = profile_to_follow.user
        current_user = request.user

        if target_user == current_user:
            return Response({'error': "You cannot follow yourself."}, status=400)

        existing_follow = Follow.objects.filter(follower=current_user, following=target_user).first()

        if existing_follow:
            existing_follow.delete()
            return Response({
                'status': 'unfollowed',
                'followers_count': Follow.objects.filter(following=target_user).count(),
                'is_following': False
            })
        else:
            Follow.objects.create(follower=current_user, following=target_user)
            return Response({
                'status': 'followed',
                'followers_count': Follow.objects.filter(following=target_user).count(),
                'is_following': True
            })

    # Followers list endpoint: GET /api/profiles/{id}/followers/
    @action(detail=True, methods=['get'])
    def followers(self, request, pk=None):
        profile = self.get_object()
        follower_ids = Follow.objects.filter(following=profile.user).values_list('follower_id', flat=True)
        profiles = UserProfile.objects.filter(user_id__in=follower_ids)
        serializer = self.get_serializer(profiles, many=True, context={'request': request})
        return Response(serializer.data)

    # Following list endpoint: GET /api/profiles/{id}/following/
    @action(detail=True, methods=['get'])
    def following(self, request, pk=None):
        profile = self.get_object()
        following_ids = Follow.objects.filter(follower=profile.user).values_list('following_id', flat=True)
        profiles = UserProfile.objects.filter(user_id__in=following_ids)
        serializer = self.get_serializer(profiles, many=True, context={'request': request})
        return Response(serializer.data)