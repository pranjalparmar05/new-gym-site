from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.utils import timezone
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