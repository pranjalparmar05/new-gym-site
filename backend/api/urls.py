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
    send_registration_otp,
    verify_registration_otp,
    login_user,
    request_password_reset,
    confirm_password_reset,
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
    path('register/send-otp/', send_registration_otp),
    path('register/verify-otp/', verify_registration_otp),
    path('login/', login_user),
    path('password-reset/request/', request_password_reset),
    path('password-reset/confirm/', confirm_password_reset),
    path('', include(router.urls)),
]