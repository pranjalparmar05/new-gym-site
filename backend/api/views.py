from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import EmailMessage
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


@api_view(['POST'])
def register_user(request):
  serializer = RegisterSerializer(data=request.data)
  if serializer.is_valid():
    user = serializer.save()
    token, created = Token.objects.get_or_create(user=user)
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
def login_user(request):
  username = request.data.get('username')
  password = request.data.get('password')
  user = authenticate(username=username, password=password)

  if user is not None:
    token, created = Token.objects.get_or_create(user=user)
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

  mailer_cfg = settings.MAILERS.get('default', {})
  mailer_backend = mailer_cfg.get('BACKEND', '')
  has_smtp_host = bool(mailer_cfg.get('OPTIONS', {}).get('host'))
  if (
      not settings.DEBUG
      and mailer_backend == 'django.core.mail.backends.smtp.EmailBackend'
      and not has_smtp_host
  ):
    return Response(
        {
            'error': (
                'Password reset email is not configured on the server yet. '
                'Please contact the gym admin.'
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
      EmailMessage(
          subject='Reset Your Password - Bhavnagar Fitness Factory',
          body=message_body,
          from_email=settings.DEFAULT_FROM_EMAIL,
          to=[user.email],
      ).send()
    except Exception:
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