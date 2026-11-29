import { createServer } from 'node:http'
import process from 'node:process' // Da acceso a valores del entorno, como process.env.PORT y process.env.FRONTEND_URL.
import cors from 'cors'
import express from 'express'
import { Server as ServidorSocket } from 'socket.io'
import ConfigManager from './services/ConfigManager.js'
import NicknameManager from './services/NicknameManager.js'
import NicknameController from './controllers/NicknameController.js'
import PartidaManager from './services/PartidaManager.js'
import PartidaController from './controllers/PartidaController.js'
import RepositorioPartidas from './services/RepositorioPartidas.js'
import RankingController from './controllers/RankingController.js'

class Servidor {
    app
    origenFrontend
    configuracion
    servidorHttp
    io
    nicknameManager
    nicknameController
    partidaManager
    partidaController
    puerto
    direccionPublica
    repositorioPartidas
    rankingController

    /*
     * Entradas: ninguna.
     * Salidas: prepara y pone en marcha el servidor HTTP, Socket.IO, la base de datos y los controladores.
     * Restricciones: requiere que config.json sea válido y que FRONTEND_URL corresponda al cliente.
     * Objetivo: iniciar el backend y aceptar conexiones HTTP y Socket.IO.
     */
    async iniciar() {
        this.crearApp()
        this.cargarConfiguracion()
        await this.conectarBaseDatos()
        this.crearServidorHttp()
        this.configurarSocket()
        this.configurarControladorNickname()
        this.configurarControladorPartidas()
        this.configurarControladorRanking()
        this.iniciarEscucha()
    }

    /*
     * Entradas: ninguna. Lee MONGODB_URI del entorno.
     * Salidas: repositorio conectado a MongoDB o, si no hay URI o falla la conexión, en modo memoria.
     * Restricciones: cargarConfiguracion debe ejecutarse antes.
     * Objetivo: preparar el almacenamiento de las partidas terminadas sin impedir que el juego arranque.
     */
    async conectarBaseDatos() {
        this.repositorioPartidas = new RepositorioPartidas(this.configuracion.baseDatos)
        try {
            const conectado = await this.repositorioPartidas.conectar(process.env.MONGODB_URI)
            console.log(conectado
                ? 'Conectado a MongoDB.'
                : 'MONGODB_URI no está definida: el historial se guardará solo en memoria.')
        } catch (error) {
            console.error(`No se pudo conectar a MongoDB (${error.message}). El historial se guardará solo en memoria.`)
        }
    }

    /*
     * Entradas: ninguna. Usa la aplicación Express y el repositorio de partidas.
     * Salidas: registra la ruta HTTP del ranking.
     * Restricciones: crearApp y conectarBaseDatos deben ejecutarse antes.
     * Objetivo: habilitar la consulta del historial de ganadores.
     */
    configurarControladorRanking() {
        this.rankingController = new RankingController(this.repositorioPartidas, this.configuracion.tematicas)
        this.rankingController.iniciar(this.app)
    }

    /*
     * Entradas: ninguna. Lee FRONTEND_URL del entorno o usa el origen del frontend local de Vite.
     * Salidas: crea la aplicación Express.
     * Restricciones: ninguna.
     * Objetivo: preparar la aplicación que atenderá las solicitudes HTTP.
     */
    crearApp() {
        this.origenFrontend = process.env.FRONTEND_URL || 'http://localhost:5173'
        this.app = express()
        this.app.use(cors({ origin: this.origenFrontend })) // Permite que el backend reciba solicitudes desde el frontend
        this.app.use(express.json())                        // Permite que el backend reciba solicitudes en formato JSON
    }

    /*
     * Entradas: ninguna. Lee la configuración desde el archivo establecido por ConfigManager.
     * Salidas: la configuración cargada en el servidor. Si no se pudo cargar, se impide que el
     *          servidor arranque y termina el programa con error.
     * Restricciones: config.json debe existir y cumplir las validaciones de ConfigManager.
     * Objetivo: cargar una sola vez los parámetros que usará el servidor.
     */
    cargarConfiguracion() {
        try {
            this.configuracion = ConfigManager.cargar()
            this.app.locals.configuracion = this.configuracion
        } catch (error) {
            console.error(`Error de configuración: ${error.message}`)
            console.error('Terminando el programa...')
            process.exit(1)
        }
    }

    /*
     * Entradas: ninguna. Usa la aplicación Express ya creada.
     * Salidas: crea el servidor HTTP que alojará Express y Socket.IO.
     * Restricciones: la aplicación Express debe existir.
     * Objetivo: compartir un mismo servidor HTTP entre Express y Socket.IO.
     */
    crearServidorHttp() {
        this.servidorHttp = createServer(this.app)
    }

    /*
     * Entradas: ninguna. Usa servidorHttp y origenFrontend previamente configurados.
     * Salidas: crea la instancia de Socket.IO con CORS habilitado para el cliente.
     * Restricciones: crearServidorHttp y crearApp deben ejecutarse antes.
     * Objetivo: habilitar conexiones en tiempo real desde el frontend.
     */
    configurarSocket() {
        this.io = new ServidorSocket(this.servidorHttp, {
            cors: {
                origin: this.origenFrontend,
                methods: ['GET', 'POST'],
            },
        })
    }

    /*
     * Entradas: ninguna. Usa la configuración cargada y la instancia Socket.IO.
     * Salidas: crea NicknameManager y NicknameController y registra el controlador en Socket.IO.
     * Restricciones: cargarConfiguracion y configurarSocket deben ejecutarse antes.
     * Objetivo: preparar la gestión de nicknames para las conexiones entrantes.
     */
    configurarControladorNickname() {
        this.nicknameManager = new NicknameManager(this.configuracion.nickname)
        this.nicknameController = new NicknameController(this.nicknameManager)
        this.nicknameController.iniciar(this.io)
    }

    /*
     * Entradas: configuración cargada, gestor de nicknames y Socket.IO previamente configurados.
     * Salidas: crea PartidaManager en memoria y registra PartidaController.
     * Restricciones: debe ejecutarse después de cargar configuración, crear Socket.IO y NicknameManager.
     * Objetivo: habilitar la consulta de opciones y la creación de partidas.
     */
    configurarControladorPartidas() {
        this.partidaManager = new PartidaManager(this.configuracion, this.repositorioPartidas)
        this.partidaController = new PartidaController(this.nicknameManager, this.partidaManager)
        this.partidaController.iniciar(this.io)
    }

    /*
     * Entradas: ninguna. Lee PORT del entorno o usa el puerto 3000.
     * Salidas: inicia el servidor HTTP y registra el mensaje para cuando empiece a escuchar.
     * Restricciones: servidorHttp debe estar creado y configurado antes.
     * Objetivo: aceptar conexiones y solicitudes entrantes.
     */
    iniciarEscucha() {
        this.puerto = process.env.PORT || 3000
        this.direccionPublica = process.env.PUBLIC_URL || `http://localhost:${this.puerto}`
        this.servidorHttp.listen(this.puerto)
        this.servidorHttp.once('listening', this.mostrarInicio.bind(this))
    }

    /*
     * Entradas: ninguna. Usa direccionPublica establecida por iniciarEscucha.
     * Salidas: escribe en consola que el servidor está disponible.
     * Restricciones: se invoca después de que el servidor HTTP empieza a escuchar.
     * Objetivo: imprimir mensaje de que el servidor ya está en ejecución.
     */
    mostrarInicio() {
        console.log(`El servidor ha iniciado (ejecutándose en ${this.direccionPublica}).`)
    }
}

new Servidor().iniciar()
