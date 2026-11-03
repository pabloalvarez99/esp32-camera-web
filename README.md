# Cámara Quilahogar

Visor de ESP32-CAM para Vercel con contraseña. Solicita una imagen cada segundo después de terminar la anterior. El navegador envía la contraseña a una función de Vercel; esa función consulta un puente local mediante un token independiente.

## Desplegar

Instala Vercel CLI, ejecuta `vercel login` y luego `node deploy.mjs`.

Configura `.env.local` con `BRIDGE_URL`, `BRIDGE_TOKEN`, `VIEW_PASSWORD` y `CAMERA_URL`. Los secretos quedan fuera de Git. `BRIDGE_URL` apunta al túnel HTTPS del puente, nunca a la dirección privada de la cámara.

## Puente

Ejecuta `node --env-file=.env.local bridge.mjs` y conecta un túnel al puerto `127.0.0.1:8787`. El PC y la cámara deben permanecer encendidos. En el equipo de instalación se administran con `systemctl --user status esp32-camera-bridge esp32-camera-tunnel`.

El túnel Quick Tunnel actual es temporal y cambia al reiniciar su proceso. Después de cambiar la URL, actualiza `BRIDGE_URL` y vuelve a ejecutar `node deploy.mjs`. Para uso permanente configura un túnel de Cloudflare con nombre y dominio estable.

La contraseña del visor se encuentra en `.env.local`; no es la contraseña Wi-Fi. Solo se publican `public/` y la función `api/frame.js`.
