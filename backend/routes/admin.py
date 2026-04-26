from django.contrib import admin

from .models import Fare, Route, Stop


class StopInline(admin.TabularInline):
    model = Stop
    extra = 0
    ordering = ("order",)


@admin.register(Route)
class RouteAdmin(admin.ModelAdmin):
    list_display = ("code", "name_bn", "total_distance_km", "minimum_fare")
    search_fields = ("code", "name_bn", "name_en")
    inlines = [StopInline]


@admin.register(Stop)
class StopAdmin(admin.ModelAdmin):
    list_display = ("route", "order", "name_bn", "distance_km")
    list_filter = ("route",)
    search_fields = ("name_bn", "name_en")
    ordering = ("route", "order")


@admin.register(Fare)
class FareAdmin(admin.ModelAdmin):
    list_display = ("route", "from_stop", "to_stop", "fare")
    list_filter = ("route",)
    search_fields = ("from_stop__name_bn", "to_stop__name_bn")
