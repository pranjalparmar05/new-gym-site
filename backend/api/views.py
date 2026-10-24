from rest_framework import viewsets
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .serializers import RegisterSerializer
from .models import UserSubscription
from .serializers import UserSubscriptionSerializer
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from .models import UserSubscription
from .serializers import UserSubscriptionSerializer
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated
from .models import GymClass, MembershipPlan, Trainer, Booking
from .serializers import (
    GymClassSerializer,
    MembershipPlanSerializer,
    TrainerSerializer,
    BookingSerializer
)



@api_view(['POST'])
def register_user(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        token, created = Token.objects.get_or_create(user=user)
        return Response({
            "message": "User registered successfully",
            "token": token.key,
            "username": user.username
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
def login_user(request):
    username = request.data.get('username')
    password = request.data.get('password')
    user = authenticate(username=username, password=password)
    
    if user is not None:
        token, created = Token.objects.get_or_create(user=user)
        return Response({
            "message": "Login successful",
            "token": token.key,
            "username": user.username
        }, status=status.HTTP_200_OK)
    
    return Response({"error": "Invalid username or password"}, status=status.HTTP_401_UNAUTHORIZED)

@api_view(['GET'])
def gym_stats(key_request, format=None):
    return Response({
        "trainers_count": Trainer.objects.count(),
        "classes_count": GymClass.objects.count(),
        "plans_count": MembershipPlan.objects.count(),
    })

class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.all().order_by('-created_at')
    serializer_class = BookingSerializer


class GymClassViewSet(viewsets.ModelViewSet):
    queryset = GymClass.objects.all()
    serializer_class = GymClassSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        # Query filtering by category if provided (e.g., ?category=Strength)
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


class UserSubscriptionViewSet(viewsets.ModelViewSet):
    queryset = UserSubscription.objects.all().order_by('-created_at')
    serializer_class = UserSubscriptionSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        user = self.request.user
        
        # Check rule: Only one subscription per calendar month per user
        now = timezone.now()
        already_subscribed = UserSubscription.objects.filter(
            user=user,
            created_at__year=now.year,
            created_at__month=now.month
        ).exists()

        if already_subscribed:
            raise ValidationError("You have already active subscription for this month.")

        serializer.save(user=user)