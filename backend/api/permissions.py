from rest_framework.permissions import BasePermission

ROLE_GROUPS = {
    "admin": "manager",
    "manager": "manager",
    "waiter": "waiter",
    "kitchen": "waiter",
}

ROLE_HIERARCHY = {
    "waiter": 1,
    "manager": 2,
}


def role_group(role):
    return ROLE_GROUPS.get(role, role)


def user_role_level(user):
    try:
        return ROLE_HIERARCHY.get(role_group(user.profile.role), 0)
    except Exception:
        return 0


class IsWaiterOrAbove(BasePermission):
    def has_permission(self, request, view):
        return user_role_level(request.user) >= 1


class IsManagerOrAbove(BasePermission):
    def has_permission(self, request, view):
        return user_role_level(request.user) >= 2


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return user_role_level(request.user) == 2
