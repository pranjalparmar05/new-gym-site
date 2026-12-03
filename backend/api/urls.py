from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    GymClassViewSet, 
    MembershipPlanViewSet, 
    TrainerViewSet, 
    BookingViewSet, 
    UserSubscriptionViewSet,
    TrainerBookingViewSet,
    UserProfileViewSet,
    PostViewSet,
    gym_stats, 
    register_user, 
    login_user
)

router = DefaultRouter()
router.register(r'classes', GymClassViewSet)
router.register(r'membership-plans', MembershipPlanViewSet)
router.register(r'trainers', TrainerViewSet)
router.register(r'bookings', BookingViewSet)
router.register(r'subscriptions', UserSubscriptionViewSet)
router.register(r'trainer-bookings', TrainerBookingViewSet)
router.register(r'profiles', UserProfileViewSet)
router.register(r'posts', PostViewSet)

urlpatterns = [
    path('stats/', gym_stats),
    path('register/', register_user),
    path('login/', login_user),
    path('', include(router.urls)),
]