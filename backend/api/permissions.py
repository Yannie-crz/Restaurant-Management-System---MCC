from rest_framework.permissions import BasePermission

ROLE_HIERARCHY = {
    "kitchen": 1,
    "waiter": 2,
    "manager": 3,
    "admin": 4,
}


def user_role_level(user):
    try:
        return ROLE_HIERARCHY.get(user.profile.role, 0)
    except Exception:
        return 0


class IsWaiterOrAbove(BasePermission):
    def has_permission(self, request, view):
        return user_role_level(request.user) >= 2


class IsManagerOrAbove(BasePermission):
    def has_permission(self, request, view):
        return user_role_level(request.user) >= 3


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return request.user.profile.role == "admin"
