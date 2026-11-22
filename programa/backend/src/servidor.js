import cors from 'cors'
import express from 'express'
import ConfigManager from './config/ConfigManager.js'

class Servidor {
    /*
     * Entradas: Ninguna. Usa variables de entorno para el puerto y la dirección pública.
     * Salidas: Inicia el servidor HTTP. Si la configuración no es válida, termina
     *          el proceso mostrando el error correspondiente.
     * Restricciones: Depende de Express, CORS y ConfigManager. El archivo JSON debe
     *                existir y cumplir las reglas definidas por ConfigManager.
     * Objetivo: Iniciar el servidor del backend y comenzar a escuchar solicitudes.
     */
    iniciar() {
        const app = express()
        app.use(cors())
        app.use(express.json())

        try {
            // app.locals permite almacenar información del servidor.
            // La configuración se conserva en app.locals.configuracion para que los servicios la consulten sin volver a leer el archivo.
            app.locals.configuracion = ConfigManager.cargar()
        } catch (error) {
            console.error(`Error de configuración: ${error.message}`)
            console.error("Terminando el programa...")
            process.exit(1)
        }

        this.puerto = process.env.PORT || 3000
        this.direccionPublica = process.env.PUBLIC_URL || `http://localhost:${this.puerto}`
        const servidorHttp = app.listen(this.puerto, () => {
           console.log(`El servidor ha iniciado (ejecutándose en ${this.direccionPublica}).`)
        })
    }
}

new Servidor().iniciar()
