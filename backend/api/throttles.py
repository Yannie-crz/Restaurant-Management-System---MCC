from rest_framework.throttling import UserRateThrottle


class ReservationCreateThrottle(UserRateThrottle):
    """Limits how many reservations a single staff user can create per minute."""
    scope = 'reservation_create'


class OrderCreateThrottle(UserRateThrottle):
    """Limits how many orders a single staff user can create per minute."""
    scope = 'order_create'
