from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register("meta", views.RestaurantMetaViewSet)
router.register("zones", views.ZoneViewSet)
router.register("tables", views.TableViewSet)
router.register("categories", views.CategoryViewSet)
router.register("menu", views.MenuItemViewSet)
router.register("reservations", views.ReservationViewSet)
router.register("orders", views.OrderViewSet)

urlpatterns = [
    path("health/", views.HealthView.as_view(), name="health"),
    path("", include(router.urls)),
]
