# Switch for AASP

**Archive only.** Use the local file under `dist/packages` in the main ZIP. This example is outside the npm release set.

AASP Project · 0.1.1-preview.11 · [中文](README.zh-CN.md)

## Try two different resets

Turn the switch on. Refresh the browser and check the existing instance. Now choose Stop, then Start. The new instance begins off. Refreshing the view and starting another instance are different operations.

To check sharing, use two views in the same owner session. Make a change in one and read it in the other before stopping the app.

Install this bundle alongside @aasp/dsh-host in DSH Web 0.3.0-rc.2. Open /aasp after signing in as the owner. Switch uses the native /aasp/switch route. Choose Start to create one instance in the off state. Stop releases it. The owner can change it with a same-origin form. The projection is shared between browser views and resets on restart. This app needs no model, other application or extra port.

Code MIT · Documentation CC BY 4.0 · See DISTRIBUTION.md.

Select 中文 for Chinese. Use Refresh status to see changes from another tab. An outdated form cannot toggle the light or stop a newer instance. If a result is unconfirmed, refresh before retrying.
