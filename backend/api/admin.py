from django.contrib import admin
from .models import GymClass, MembershipPlan, Trainer, Booking, UserSubscription

@admin.register(UserSubscription)
class UserSubscriptionAdmin(admin.ModelAdmin):
    list_display = ('receipt_number', 'user', 'plan_name', 'amount', 'payment_method', 'created_at')
    list_filter = ('plan_name', 'created_at')
    search_fields = ('receipt_number', 'user__username', 'plan_name')
    readonly_fields = ('receipt_number', 'created_at')

@admin.register(GymClass)
class GymClassAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'time', 'trainer_name')

@admin.register(MembershipPlan)
class MembershipPlanAdmin(admin.ModelAdmin):
    list_display = ('name', 'monthly_price', 'is_popular')

@admin.register(Trainer)
class TrainerAdmin(admin.ModelAdmin):
    list_display = ('name', 'role', 'experience')

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'selected_item', 'created_at')