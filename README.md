# EmolientePlus

Punto de venta para practicar el registro de clientes, el control de inventario y los reportes diarios. Interfaz adaptable en HTML, CSS y JavaScript nativo.

## Probar la aplicación

Ejecuta `python -m http.server 8000` en la carpeta del proyecto y abre http://localhost:8000. En una sesión limpia, pulsa **Probar con datos de ejemplo** o registra tus propios datos ficticios.

1. Añade tres emolientes clásicos a un pedido del cliente de ejemplo.
2. Comprueba el subtotal de S/ 10.50, el IGV de S/ 1.89 y el total de S/ 12.39. La venta acredita tres puntos y un obsequio.
3. Recarga y consulta Reportes. Deben quedar 21 unidades y una venta para la fecha de Lima. Cambia de fecha para revisar otra jornada.

Los importes se calculan en céntimos. El IGV se redondea sobre el subtotal. Los obsequios se registran por separado del stock comercial según la regla original. Se entrega pan con lomito si el total supera S/ 20 o emoliente con pan con pollo si supera S/ 10 y llega hasta S/ 20.

## Alcance

El navegador conserva los registros en localStorage bajo `emolientePlus:v1`. El carrito pendiente se descarta al recargar. Usa una sola pestaña y datos ficticios. Borrar los datos del sitio elimina los registros. La práctica carece de servidor, autenticación, sincronización y emisión de comprobantes fiscales.
