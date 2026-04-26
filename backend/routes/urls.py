from django.urls import path

from .views import FareLookupView, RouteDetailView, RouteListView


urlpatterns = [
    path("routes/", RouteListView.as_view(), name="route-list"),
    path("routes/<int:pk>/", RouteDetailView.as_view(), name="route-detail"),
    path("fares/", FareLookupView.as_view(), name="fare-lookup"),
]
