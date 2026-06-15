from django.contrib import admin
from .models import UserProfile, RestaurantMeta, Zone, Table, Category, MenuItem, Reservation, Order

admin.site.register(UserProfile)
admin.site.register(RestaurantMeta)
admin.site.register(Zone)
admin.site.register(Table)
admin.site.register(Category)
admin.site.register(MenuItem)
admin.site.register(Reservation)
admin.site.register(Order)
