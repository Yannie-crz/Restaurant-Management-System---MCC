from django.db import migrations, models


def map_roles(apps, schema_editor):
    UserProfile = apps.get_model("api", "UserProfile")
    for profile in UserProfile.objects.all():
        if profile.role in ["admin", "manager"]:
            profile.role = "manager"
        else:
            profile.role = "waiter"
        profile.save(update_fields=["role"])


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="userprofile",
            name="pin",
            field=models.CharField(blank=True, max_length=10, null=True, unique=True),
        ),
        migrations.RunPython(map_roles, migrations.RunPython.noop),
    ]
