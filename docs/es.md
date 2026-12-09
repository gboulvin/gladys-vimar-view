# Vimar View

Controle su domótica Vimar By-me / VIEW en local desde Gladys.

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **Vimar View** y haga clic en **Instalar**. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** e indique la **dirección** (IP o nombre) y el **puerto HTTPS** de su servidor web Vimar, y el **usuario** y la **contraseña** de una cuenta de ese servidor. La integración solo habla con el servidor web de su red local: nada pasa por la nube. El servidor web usa un certificado autofirmado, aceptado solo para esta dirección. Haga clic en **Probar la conexión y buscar dispositivos**.

## Uso

Las luces, reguladores, enchufes y persianas de la instalación aparecen en la pestaña Descubrimiento de Gladys: añádalos y úselos en paneles y escenas. Los estados se leen en el intervalo elegido (mínimo un minuto), por lo que un cambio en un interruptor de pared aparece con ese retraso. Las persianas no devuelven su posición: Gladys envía abrir, cerrar o detener.

## Escenas y paneles

**Disparadores**: _Estado de un dispositivo cambiado_ (filtro por dispositivo; variables: nombre del dispositivo, nuevo valor), _Servidor Vimar inaccesible_ y _Servidor Vimar de nuevo accesible_.

**Acciones**: _Encender o apagar un dispositivo_, _Mover una persiana_ (abrir, cerrar, detener), _Actualizar estados Vimar_ (salida: número de dispositivos actualizados).

**Widget**: _Estado de Vimar_ muestra la conexión al servidor web, el número de dispositivos y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-vimar-view/issues). Otros objetos Vimar (termostatos, escenarios...) aún no son compatibles.
