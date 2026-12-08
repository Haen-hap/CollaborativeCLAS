import { useCallback, useEffect, useState } from "react";

export const LANGUAGE_KEY = "cclas_language";
export const LANGUAGE_EVENT = "cclas-language-change";

const FALLBACK_MESSAGES = {
  es: {
    "app.title": "GBM CCLAS · La Ruta de Nina",
    "language.group": "Idioma",
    "language.spanish": "Cambiar idioma a Español",
    "language.english": "Cambiar idioma a Inglés",
    "qr.badge": "CREDENCIAL · QR",
    "qr.kicker": "Punto de Acceso Comunitario · Smart Oasis",
    "qr.title": "Pase de Ingreso Digital",
    "qr.summary":
      "Escanee este código desde la cámara del teléfono para iniciar la evaluación sin necesidad de cuenta ni contraseña.",
    "qr.canvasAria": "Código QR de acceso para {url}",
    "qr.faultPrefix": "Error al generar la matriz: {message}",
    "qr.faultDefault": "No se pudo sintetizar la matriz.",
    "qr.caption": "Codificación ISO/IEC 18004 · Nivel L",
    "qr.meta.rootLabel": "Destino raíz",
    "qr.meta.modeLabel": "Modo de entrada",
    "qr.meta.modeValue": "Cero teclado · Anónimo (Ley 81)",
    "qr.download": "Descargar credencial PNG",
    "qr.networkHint":
      "Mantenga el teléfono y el servidor en la misma red Wi-Fi cuando opere en entorno local de kiosco.",
    "qr.devPortNotice":
      "Esta vista está en el puerto de desarrollo 5173, que no está disponible para teléfonos. Abra /qr desde la dirección del servidor en el puerto 80.",
    "mapa.filter.all": "Todos",
    "mapa.filter.critical": "Crítico",
    "mapa.filter.high": "Alto",
    "mapa.filter.moderate": "Moderado",
    "mapa.filter.low": "Bajo",
    "mapa.filter.noData": "Sin datos",
    "mapa.gate.checkingEyebrow": "Acceso institucional",
    "mapa.gate.checkingTitle": "Verificando sesión",
    "mapa.gate.checkingCopy":
      "Validando tus credenciales en la red autorizada...",
    "mapa.gate.deniedEyebrow": "Acceso denegado",
    "mapa.gate.deniedTitle": "Red no autorizada",
    "mapa.gate.deniedCopy":
      "Acceso denegado (403): Tu dispositivo o conexión no se encuentra en la red administrativa autorizada.",
    "mapa.gate.back": "← Volver al inicio",
    "mapa.header.eyebrow": "CCLAS · MAPA",
    "mapa.header.title": "Mapa de vulnerabilidad",
    "mapa.nav.aria": "Navegación del mapa",
    "mapa.nav.map": "Mapa",
    "mapa.nav.data": "Analítica",
    "mapa.nav.admin": "Operaciones",
    "mapa.source.demo": "Datos de demostración",
    "mapa.source.live": "Datos conectados",
    "mapa.actions.switchLive": "Ver datos en vivo",
    "mapa.actions.switchDemo": "Ver demostración",
    "mapa.actions.logout": "Cerrar sesión",
    "mapa.controls.aria": "Controles del mapa",
    "mapa.filters.aria": "Filtros por nivel de vulnerabilidad",
    "mapa.search.placeholder": "Buscar zona o código",
    "mapa.search.aria": "Buscar zona o código",
    "mapa.search.submit": "Buscar",
    "mapa.search.noResults":
      "No hay zonas que coincidan con la búsqueda.",
    "mapa.notice.syncing": "Sincronizando datos…",
    "mapa.notice.offline":
      "Servicio no disponible: se muestran datos de demostración.",
    "mapa.notice.retry": "Reintentar",
    "mapa.offline.badge": "Mapa vectorial · Modo LAN sin internet",
    "mapa.offline.retry": "Reintentar",
    "mapa.popup.rank": "Rango",
    "mapa.popup.avgScore": "Puntaje promedio",
    "mapa.popup.sessions": "Sesiones",
    "mapa.popup.breakdown": "Desglose",
    "mapa.popup.breakdownValue": "{red} rojo · {yellow} amarillo · {green} verde",
    "mapa.popup.criticalIndex": "Índice crítico",
    "mapa.popup.weakest": "Competencia más débil",
    "mapa.popup.noData": "Sin datos",
    "mapa.legend.aria": "Leyenda del mapa",
    "mapa.legend.title": "Leyenda",
    "mapa.legend.global": "Índice crítico global",
    "mapa.legend.coordinatesNote":
      "Los marcadores usan coordenadas aproximadas por corregimiento.",
    "mapa.level.critical": "Crítico",
    "mapa.level.high": "Alto",
    "mapa.level.moderate": "Moderado",
    "mapa.level.low": "Bajo",
    "mapa.level.noData": "Sin datos",
    "analytics.gate.eyebrow": "Acceso institucional",
    "analytics.gate.title": "Centro de analítica",
    "analytics.gate.copy":
      "Accede al panel de impacto comunitario con tu PIN autorizado.",
    "analytics.gate.pinLabel": "PIN de acceso",
    "analytics.gate.pinError":
      "PIN incorrecto. Verifica tus credenciales e inténtalo de nuevo.",
    "analytics.gate.unlock": "Desbloquear dashboard",
    "analytics.gate.backLink": "Volver a la evaluación",
    "analytics.header.eyebrow": "CCLAS · TELEMETRÍA",
    "analytics.header.title": "Impacto comunitario",
    "analytics.header.adminLink": "Panel de Operaciones",
    "analytics.tabs.aria": "Vistas del centro de analítica",
    "analytics.tabs.general": "Resumen general",
    "analytics.tabs.territorial": "Análisis territorial",
    "analytics.tabs.map": "Mapa",
    "analytics.tabs.mapDisabledTitle": "Vista de mapa no disponible",
    "analytics.source.live": "LIVE · Datos conectados",
    "analytics.source.demo": "DEMO · Simulación manual",
    "analytics.source.error": "ERROR DE API",
    "analytics.source.loading": "Cargando datos",
    "analytics.actions.simulate": "Simular muestra",
    "analytics.actions.simulateTitle":
      "Generar una muestra simulada de 50 sesiones",
    "analytics.actions.simulateAria": "Simular muestra de 50 sesiones",
    "analytics.actions.restore": "Conectar",
    "analytics.actions.restoreTitle": "Conectar los datos reales",
    "analytics.actions.restoreAria": "Conectar datos reales",
    "analytics.actions.csvTitle": "Exportar los datos en CSV",
    "analytics.actions.csvAria": "Exportar CSV",
    "analytics.actions.excel": "Excel",
    "analytics.actions.excelTitle": "Exportar los datos en Excel",
    "analytics.actions.excelAria": "Exportar Excel",
    "analytics.actions.lock": "Bloquear",
    "analytics.actions.lockTitle": "Bloquear la vista",
    "analytics.actions.lockAria": "Bloquear vista",
    "analytics.notice.syncing": "Sincronizando datos…",
    "analytics.notice.offline":
      "Servicio no disponible: se muestran datos de demostración.",
    "analytics.metrics.aria": "Indicadores principales",
    "analytics.metrics.totalSessions": "Sesiones totales",
    "analytics.metrics.cumulativeParticipation": "Participación acumulada",
    "analytics.metrics.completionRate": "Tasa de finalización",
    "analytics.metrics.completedOfTotal": "{completed} de {total} sesiones",
    "analytics.metrics.abandonmentRate": "Tasa de abandono",
    "analytics.metrics.abandonedCount": "{abandoned} sesiones sin completar",
    "analytics.metrics.globalAverage": "Puntaje global promedio",
    "analytics.metrics.averageScorePercentage": "Puntaje promedio (%)",
    "analytics.metrics.competencyAverage": "Promedio de competencias",
    "analytics.charts.aria": "Gráficas ejecutivas del resumen",
    "analytics.charts.competencyEyebrow": "Competencias",
    "analytics.charts.competencyTitle": "Promedio por competencia",
    "analytics.charts.competencyAria":
      "Porcentaje promedio del puntaje máximo por competencia",
    "analytics.charts.evolutionEyebrow": "Tendencia",
    "analytics.charts.evolutionTitle": "Evaluaciones y puntaje promedio",
    "analytics.charts.evolutionAria":
      "Evolución de evaluaciones completadas y puntaje promedio",
    "analytics.charts.now": "Ahora",
    "analytics.charts.average": "Puntaje promedio",
    "analytics.charts.evaluations": "Evaluaciones completadas",
    "analytics.charts.liveFewSessions":
      "LIVE: solo {count} evaluaciones completadas. La API entrega acumulados sin fechas; se muestra un único punto real, no una curva inventada.",
    "analytics.charts.liveAggregateOnly":
      "LIVE: la API entrega un promedio acumulado, pero no historial por fecha; se muestra una observación real.",
    "analytics.charts.liveNoSessions":
      "LIVE: aún no hay evaluaciones completadas. No se muestra una tendencia; la API no ofrece historial fechado.",
    "analytics.charts.demoNote":
      "DEMO: curva ilustrativa de 12 periodos para presentación; no representa una serie histórica real.",
    "analytics.charts.apiError":
      "No hay datos verificables para graficar. Revisa la conexión con la API.",
    "analytics.charts.loading": "Cargando datos de las gráficas…",
    "analytics.traffic.eyebrow": "Distribución de niveles",
    "analytics.traffic.title": "Semáforo de literacidad",
    "analytics.traffic.completed": "{count} completadas",
    "analytics.traffic.stackAria": "Distribución proporcional de niveles",
    "analytics.traffic.sessionsUnit": "sesiones",
    "analytics.status.red.level": "Intervención prioritaria",
    "analytics.status.red.hint": "Nivel crítico",
    "analytics.status.red.tag": "Prioridad",
    "analytics.status.red.priority": "Prioridad alta",
    "analytics.status.yellow.level": "En refuerzo",
    "analytics.status.yellow.hint": "En desarrollo",
    "analytics.status.yellow.tag": "En refuerzo",
    "analytics.status.yellow.priority": "Refuerzo",
    "analytics.status.green.level": "Autónomo",
    "analytics.status.green.hint": "Competente",
    "analytics.status.green.tag": "Autónomo",
    "analytics.status.green.priority": "Seguimiento",
    "analytics.funnel.eyebrow": "Flujo de participación",
    "analytics.funnel.title": "Embudo de participación",
    "analytics.funnel.started": "Sesiones iniciadas",
    "analytics.funnel.completed": "Sesiones completadas",
    "analytics.funnel.abandoned": "Sesiones abandonadas",
    "analytics.competencies.eyebrow": "Competencias evaluadas",
    "analytics.competencies.title":
      "Resultados por competencia de literacidad",
    "analytics.competencies.colArea": "Área",
    "analytics.competencies.colCompetency": "Competencia",
    "analytics.competencies.colProgress": "Avance",
    "analytics.competencies.colScore": "Puntaje",
    "analytics.competencies.colStatus": "Estado",
    "analytics.competency.c1": "Señales visuales",
    "analytics.competency.c2": "Comprensión de lectura",
    "analytics.competency.c3": "Uso de íconos móviles",
    "analytics.competency.c4": "Ciberseguridad",
    "analytics.competency.status.priority": "Prioridad",
    "analytics.competency.status.reinforcement": "En refuerzo",
    "analytics.competency.status.stable": "Estable",
    "analytics.actionsPanel.eyebrow": "Acciones prioritarias",
    "analytics.actionsPanel.title": "Plan de acción recomendado",
    "analytics.actionsPanel.item1Title": "Priorizar {name} ({code})",
    "analytics.actionsPanel.item1Body":
      "Diseñar un taller focalizado porque es la competencia con menor avance relativo.",
    "analytics.actionsPanel.item2TitleOne":
      "Desplegar facilitadores en 1 zona de intervención prioritaria",
    "analytics.actionsPanel.item2TitleMany":
      "Desplegar facilitadores en {count} zonas de intervención prioritaria",
    "analytics.actionsPanel.item2TitleNone":
      "Desplegar facilitadores en las zonas de intervención prioritaria",
    "analytics.actionsPanel.item2Body":
      "Concentrar acompañamiento presencial donde el semáforo indica intervención prioritaria.",
    "analytics.actionsPanel.item3Title": "Reducir el abandono del {rate}%",
    "analytics.actionsPanel.item3Body":
      "Activar recordatorios y seguimiento temprano para recuperar sesiones incompletas.",
    "analytics.zones.eyebrow": "Zonas de intervención",
    "analytics.zones.title": "Desglose territorial",
    "analytics.zones.colZone": "Zona",
    "analytics.zones.colSessions": "Sesiones",
    "analytics.zones.colCriticalIndex": "Índice crítico",
    "analytics.zones.colScore": "Puntaje",
    "analytics.zones.colStatus": "Estado",
    "analytics.zones.colPriority": "Prioridad",
    "analytics.zones.onlyWithData": "Solo zonas con datos",
    "analytics.map.eyebrow": "Cobertura territorial",
    "analytics.map.title": "Mapa de cobertura",
    "analytics.map.country": "Panamá",
    "analytics.map.popupStats":
      "{total} sesiones · Índice crítico: {index}%",
    "analytics.map.popupStatus": "Estado: {status}",
    "intelligence.dashboardAria": "Panel de análisis e inteligencia",
    "intelligence.source.live": "LIVE · Datos conectados",
    "intelligence.source.demo": "DEMO · Simulación manual",
    "intelligence.source.error": "ERROR DE API",
    "intelligence.source.loading": "Cargando datos",
    "intelligence.source.apiError": "No se pudieron cargar los datos de inteligencia",
    "intelligence.source.retry": "Reintentar",
    "intelligence.insights.aria":
      "Hallazgos prioritarios y recomendaciones",
    "intelligence.insights.eyebrow": "Resumen operativo",
    "intelligence.insights.title":
      "Hallazgos prioritarios y recomendaciones",
    "intelligence.insights.globalIndex": "Índice crítico global: {index}%",
    "intelligence.alert.empty":
      "Sin registros territoriales suficientes para estimar el índice de vulnerabilidad crítica.",
    "intelligence.alert.noCritical":
      "Sin sesiones críticas registradas en el corte actual. La zona con menor promedio relativo es {zone} ({score} / 9); se sugiere seguimiento preventivo.",
    "intelligence.alert.criticalLabel": "Atención prioritaria:",
    "intelligence.alert.criticalText":
      "La zona {zone} ({code}) tiene un índice crítico de {index}%. Se sugiere despliegue urgente de campaña educativa de Ciberseguridad.",
    "intelligence.kioskInsight.outlierTitle":
      "Variación detectada en punto de acceso",
    "intelligence.kioskInsight.topTitle":
      "Punto de acceso con mayor variación de resultados",
    "intelligence.kioskInsight.bodyPrefix":
      "Presenta una variación en Ciberseguridad (C4) de ",
    "intelligence.kioskInsight.bodyMiddle":
      ", con un rango común de respuestas entre ",
    "intelligence.kioskInsight.bodyRange": "{p25} y {p75} pts",
    "intelligence.kioskInsight.assistedRec":
      " Se recomienda activar modo asistido en este punto para nivelar brechas digitales.",
    "intelligence.c4Summary.title":
      "Consistencia general en Ciberseguridad (C4)",
    "intelligence.c4Summary.bodyPrefix": "Se detectaron ",
    "intelligence.c4Summary.bodySuffix":
      " punto(s) de acceso con diferencias marcadas en los resultados frente al promedio general ({avg} / 3.0 pts).",
    "intelligence.consistency.uniform": "Muy uniforme",
    "intelligence.consistency.consistent": "Consistente",
    "intelligence.consistency.highVariation": "Alta variación",
    "intelligence.zones.aria": "Ranking de vulnerabilidad por zona",
    "intelligence.zones.eyebrow": "Índice de vulnerabilidad territorial",
    "intelligence.zones.title": "Prioridad territorial por zona",
    "intelligence.zones.subtitle":
      "Clasificación según el porcentaje de participantes en nivel de apoyo prioritario (Rojo). La zona líder solo se resalta en rojo cuando existen sesiones en nivel crítico.",
    "intelligence.zones.countPill": "{count} zonas evaluadas",
    "intelligence.zones.colRank": "Rango",
    "intelligence.zones.colZone": "Zona",
    "intelligence.zones.colSessions": "Sesiones (Rojo / Amarillo / Verde)",
    "intelligence.zones.colAvgScore": "Puntaje promedio",
    "intelligence.zones.colCriticalIndex":
      "Índice crítico (% apoyo prioritario)",
    "intelligence.zones.tagPriority": "PRIORIDAD",
    "intelligence.zones.tagFollowUp": "SEGUIMIENTO",
    "intelligence.zones.codeLabel": "Código {code}",
    "intelligence.zones.empty": "No hay datos de zonas disponibles.",
    "intelligence.zones.breakdown":
      "(Rojo: {red} · Amarillo: {yellow} · Verde: {green})",
    "intelligence.kiosks.aria":
      "Desempeño y consistencia en Ciberseguridad por kiosco",
    "intelligence.kiosks.eyebrow": "Desempeño por punto de acceso",
    "intelligence.kiosks.title":
      "Resultados de Ciberseguridad (C4) por kiosco",
    "intelligence.kiosks.subtitle":
      "Puntaje promedio en Ciberseguridad, consistencia de respuestas y tiempo promedio de resolución en cada punto.",
    "intelligence.kiosks.avgPill":
      "Promedio en Ciberseguridad (C4): {avg} / 3",
    "intelligence.kiosks.colAccessPoint": "Punto de acceso",
    "intelligence.kiosks.colSessions": "Sesiones",
    "intelligence.kiosks.colAvgC4": "Promedio en Ciberseguridad (C4)",
    "intelligence.kiosks.colConsistency": "Consistencia de resultados",
    "intelligence.kiosks.colDuration": "Duración media",
    "intelligence.kiosks.colStatus": "Estado",
    "intelligence.kiosks.zoneChannel": "Zona {code}",
    "intelligence.kiosks.webChannel": "Canal Web",
    "intelligence.kiosks.variationLine":
      "Variación: ±{stddev} pts ({label})",
    "intelligence.kiosks.rangeLine":
      "Rango común de respuestas: {p25} a {p75} pts",
    "intelligence.kiosks.durationValue":
      "{avg} seg (variación de ±{stddev} seg)",
    "intelligence.kiosks.statusReview": "Revisar variación",
    "intelligence.kiosks.statusStable": "Estable",
    "intelligence.kiosks.empty": "No hay datos de puntos de acceso disponibles.",
    "admin.dashboard.loading": "Cargando estadísticas del panel…",
    "admin.dashboard.error":
      "No se pudieron cargar las estadísticas en vivo: {error}",
    "admin.dashboard.tryAgain": "Reintentar",
    "admin.dashboard.scope":
      "Las estadísticas incluyen únicamente evaluaciones completadas con resultados guardados.",
    "admin.dashboard.refresh": "Actualizar datos",
    "admin.dashboard.statsAria": "Estadísticas resumidas de evaluación",
    "admin.dashboard.totalSubmissions": "Envíos totales",
    "admin.dashboard.totalSubmissionsHelp":
      "Evaluaciones completadas con resultados guardados.",
    "admin.dashboard.averageScore": "Puntaje promedio",
    "admin.dashboard.averageScoreHelp":
      "Porcentaje promedio de aciertos, según el total de preguntas de cada evaluación.",
    "admin.dashboard.mostCommon": "Clasificación más común",
    "admin.dashboard.noData": "Sin datos",
    "admin.dashboard.noCompletedToClassify":
      "Aún no hay resultados completados para clasificar.",
    "admin.dashboard.completedCountOne": "1 evaluación completada.",
    "admin.dashboard.completedCountMany": "{count} evaluaciones completadas.",
    "admin.dashboard.distributionTitle": "Distribución por clasificación",
    "admin.dashboard.distributionSubtitle":
      "Conteos y porcentajes de evaluaciones completadas con resultados guardados.",
    "admin.dashboard.empty":
      "Aún no hay evaluaciones completadas disponibles.",
    "admin.dashboard.class.red": "Rojo (Apoyo prioritario)",
    "admin.dashboard.class.yellow": "Amarillo (En desarrollo)",
    "admin.dashboard.class.green": "Verde (Nivel sólido)",
    "admin.panel.eyebrow": "Operaciones",
    "admin.panel.title": "Panel de Operaciones",
    "admin.panel.description":
      "Supervisa la auditoría, el estado de respaldo y la configuración de red.",
    "admin.panel.navAria": "Navegación de operaciones",
    "admin.panel.toAnalytics": "Ir a Analítica",
    "admin.panel.toMap": "Ir al Mapa",
    "admin.panel.backLink": "Volver a la evaluación",
    "admin.panel.workspaceEyebrow": "Centro de operaciones",
    "admin.panel.badgeWorkspace": "Operaciones",
    "admin.panel.logout": "Cerrar sesión",
    "admin.pages.audit.label": "Auditoría",
    "admin.pages.audit.title": "Registro de auditoría",
    "admin.pages.audit.description":
      "Últimos eventos administrativos registrados en el sistema.",
    "admin.pages.backup.label": "Respaldos",
    "admin.pages.backup.title": "Estado de respaldo",
    "admin.pages.backup.description":
      "Estado conocido del respaldo automático más reciente.",
    "admin.pages.network.label": "Red",
    "admin.pages.network.title": "Configuración de red",
    "admin.pages.network.description":
      "Redes administrativas permitidas y modo de evento.",
    "admin.ops.audit.loading": "Cargando registros de auditoría…",
    "admin.ops.audit.error":
      "No se pudieron cargar los registros: {error}",
    "admin.ops.audit.empty": "No hay eventos de auditoría registrados.",
    "admin.ops.audit.retry": "Reintentar",
    "admin.ops.audit.colTimestamp": "Fecha",
    "admin.ops.audit.colEvent": "Evento",
    "admin.ops.audit.colActor": "Actor",
    "admin.ops.audit.colIp": "IP cliente",
    "admin.ops.audit.colPath": "Ruta",
    "admin.ops.audit.colStatus": "Estado",
    "admin.ops.audit.colDetails": "Detalles",
    "admin.ops.audit.unknownActor": "Sistema",
    "admin.ops.backup.loading": "Cargando estado de respaldo…",
    "admin.ops.backup.error":
      "No se pudo cargar el estado de respaldo: {error}",
    "admin.ops.backup.retry": "Reintentar",
    "admin.ops.backup.unavailable": "El estado del respaldo no está disponible.",
    "admin.ops.backup.status.ok": "Correcto",
    "admin.ops.backup.status.success": "Correcto",
    "admin.ops.backup.status.failed": "Fallido",
    "admin.ops.backup.status.unavailable": "No disponible",
    "admin.ops.network.loading": "Cargando configuración de red…",
    "admin.ops.network.error":
      "No se pudo cargar la configuración de red: {error}",
    "admin.ops.network.retry": "Reintentar",
    "admin.ops.network.readOnly":
      "Solo lectura: se requiere el rol superadmin para modificar la configuración de red.",
    "admin.ops.network.allowedCidrs": "Redes autorizadas",
    "admin.ops.network.eventMode": "Modo de evento",
    "admin.ops.network.eventMode.lan_offline": "LAN sin conexión",
    "admin.ops.network.eventMode.corporate_lan": "LAN corporativa",
    "admin.ops.network.eventMode.public_domain": "Dominio público",
    "admin.ops.network.source": "Origen",
    "admin.ops.network.source.env_default": "Valores por defecto del entorno",
    "admin.ops.network.source.database": "Base de datos",
    "admin.ops.network.clientIp": "IP del cliente",
    "admin.ops.network.suggestedCidr": "CIDR sugerido",
    "admin.ops.network.noSuggestion": "No disponible",
    "admin.ops.network.addCurrentNetwork": "Agregar mi red actual",
    "admin.ops.network.alreadyPresent": "La red actual ya está en la lista.",
    "admin.ops.network.quickEyebrow": "Acceso de red",
    "admin.ops.network.quickTitle": "Detección rápida de red",
    "admin.ops.network.lanChecking": "Buscando una interfaz LAN activa…",
    "admin.ops.network.lanUnavailable":
      "No se detectó una interfaz LAN IPv4 activa en el servidor.",
    "admin.ops.network.lanError":
      "No se pudo consultar /lan-info.json ({error}).",
    "admin.ops.network.lanAuthorized": "La red Wi-Fi actual ya tiene acceso",
    "admin.ops.network.networkName": "Nombre de la red",
    "admin.ops.network.quickNameDefault": "Wi-Fi Corporativo / Sala",
    "admin.ops.network.authorizeCurrent": "+ Autorizar esta red",
    "admin.ops.network.addHotspot": "+ Hotspot de campo (10.42.0.0/24)",
    "admin.ops.network.hotspotPresent": "El Hotspot de campo ya está autorizado.",
    "admin.ops.network.hotspotName": "Hotspot de campo",
    "admin.ops.network.system": "Sistema",
    "admin.ops.network.currentWifi": "Wi-Fi actual",
    "admin.ops.network.currentConnection": "Tu conexión",
    "admin.ops.network.systemName.localServer": "Servidor local",
    "admin.ops.network.systemName.localhostIpv6": "Localhost IPv6",
    "admin.ops.network.systemName.docker": "Red interna Docker",
    "admin.ops.network.systemName.hotspot": "Hotspot de campo",
    "admin.ops.network.remove": "Quitar",
    "admin.ops.network.removeNamed": "Quitar {name}",
    "admin.ops.network.empty": "Aún no hay redes autorizadas.",
    "admin.ops.network.lockoutTooltip":
      "No puedes quitar la única red que autoriza tu conexión administrativa actual.",
    "admin.ops.network.manualTitle": "Agregar red manualmente",
    "admin.ops.network.manualNamePlaceholder": "Wi-Fi Sala GBM",
    "admin.ops.network.ipOrCidr": "IP o subred",
    "admin.ops.network.addManual": "Agregar red",
    "admin.ops.network.manualHelp":
      "Una IPv4 sin máscara se agrega como una subred /24.",
    "admin.ops.network.save": "Guardar configuración",
    "admin.ops.network.saving": "Guardando…",
    "admin.ops.network.saved": "Configuración actualizada.",
    "admin.ops.network.invalidEmpty": "Agrega al menos una red CIDR.",
    "admin.ops.network.errorSave": "No se pudo guardar: {error}",
    "scoringGuide.button": "Guía de puntuación",
    "scoringGuide.aria": "Abrir la guía de puntuación",
    "scoringGuide.close": "Cerrar la guía de puntuación",
    "scoringGuide.eyebrow": "CCLAS · PUNTAJE",
    "scoringGuide.title": "Cómo se calcula el puntaje de CCLAS",
    "scoringGuide.subtitle":
      "Una explicación sencilla y visual de cómo cada respuesta se convierte en un resultado final.",
    "scoringGuide.totalLabel": "Puntaje total",
    "scoringGuide.points": "{points} puntos",
    "scoringGuide.totalAria":
      "Total de 9 puntos repartidos entre cuatro competencias",
    "scoringGuide.max": "Máx. {max}",
    "scoringGuide.competenciesTitle": "Cuánto aporta cada competencia",
    "scoringGuide.competenciesNote":
      "Cada competencia vale una cantidad fija de puntos. Juntas suman 9.",
    "scoringGuide.c1.hint": "Reconocer letreros y símbolos comunes",
    "scoringGuide.c2.hint": "Comprender frases cortas",
    "scoringGuide.c3.hint": "Usar los íconos del celular",
    "scoringGuide.c4.hint": "Mantenerse seguro en línea",
    "scoringGuide.semaphoreTitle": "Qué significa cada nivel del semáforo",
    "scoringGuide.level.red": "Rojo",
    "scoringGuide.level.yellow": "Amarillo",
    "scoringGuide.level.green": "Verde",
    "scoringGuide.level.red.range": "0 – 3 puntos",
    "scoringGuide.level.yellow.range": "4 – 6 puntos",
    "scoringGuide.level.green.range": "7 – 9 puntos",
    "scoringGuide.level.red.desc":
      "Requiere apoyo prioritario. Se recomiendan cursos gratis y práctica guiada.",
    "scoringGuide.level.yellow.desc":
      "Va por buen camino. Un poco más de práctica reforzará estas habilidades.",
    "scoringGuide.level.green.desc":
      "Nivel sólido y autónomo. La persona puede resolver tareas cotidianas de lectura y digitales.",
    "scoringGuide.questionsTitle": "13 preguntas, normalizadas a 9 puntos",
    "scoringGuide.questionsNote":
      "El juego hace 13 preguntas en cuatro habilidades. Las respuestas se ajustan automáticamente a la escala de 9 puntos y el servidor valida cada resultado antes de guardarlo.",
    "scoringGuide.flow.questions": "13 preguntas",
    "scoringGuide.flow.scale": "Escala de 9 puntos",
    "scoringGuide.flow.server": "Validado por el servidor",
  },
  en: {
    "app.title": "GBM CCLAS · Nina's Route",
    "language.group": "Language",
    "language.spanish": "Switch language to Spanish",
    "language.english": "Switch language to English",
    "qr.badge": "CREDENTIAL · QR",
    "qr.kicker": "Community Access Point · Smart Oasis",
    "qr.title": "Digital Entry Pass",
    "qr.summary":
      "Scan this code with your phone camera to start the assessment without needing an account or password.",
    "qr.canvasAria": "Access QR code for {url}",
    "qr.faultPrefix": "Unable to generate matrix: {message}",
    "qr.faultDefault": "Unable to synthesize matrix.",
    "qr.caption": "ISO/IEC 18004 Encoding · Level L",
    "qr.meta.rootLabel": "Root destination",
    "qr.meta.modeLabel": "Entry mode",
    "qr.meta.modeValue": "Zero keyboard · Anonymous (Law 81)",
    "qr.download": "Download PNG credential",
    "qr.networkHint":
      "Keep the phone and server on the same Wi-Fi network when operating in a local kiosk environment.",
    "qr.devPortNotice":
      "This page is using development port 5173, which is not available to phones. Open /qr from the server address on port 80.",
    "mapa.filter.all": "All",
    "mapa.filter.critical": "Critical",
    "mapa.filter.high": "High",
    "mapa.filter.moderate": "Moderate",
    "mapa.filter.low": "Low",
    "mapa.filter.noData": "No data",
    "mapa.gate.checkingEyebrow": "Institutional access",
    "mapa.gate.checkingTitle": "Verifying session",
    "mapa.gate.checkingCopy":
      "Validating your credentials on the authorized network...",
    "mapa.gate.deniedEyebrow": "Access denied",
    "mapa.gate.deniedTitle": "Unauthorized network",
    "mapa.gate.deniedCopy":
      "Access denied (403): Your device or connection is not on the authorized administrative network.",
    "mapa.gate.back": "← Back to home",
    "mapa.header.eyebrow": "CCLAS · MAP",
    "mapa.header.title": "Vulnerability map",
    "mapa.nav.aria": "Map navigation",
    "mapa.nav.map": "Map",
    "mapa.nav.data": "Analytics",
    "mapa.nav.admin": "Operations",
    "mapa.source.demo": "Demo data",
    "mapa.source.live": "Connected data",
    "mapa.actions.switchLive": "View live data",
    "mapa.actions.switchDemo": "View demo",
    "mapa.actions.logout": "Log out",
    "mapa.controls.aria": "Map controls",
    "mapa.filters.aria": "Vulnerability level filters",
    "mapa.search.placeholder": "Search zone or code",
    "mapa.search.aria": "Search zone or code",
    "mapa.search.submit": "Search",
    "mapa.search.noResults": "No zones match your search.",
    "mapa.notice.syncing": "Syncing data…",
    "mapa.notice.offline": "Service unavailable: showing demo data.",
    "mapa.notice.retry": "Retry",
    "mapa.offline.badge": "Vector map · LAN mode without internet",
    "mapa.offline.retry": "Retry",
    "mapa.popup.rank": "Rank",
    "mapa.popup.avgScore": "Average score",
    "mapa.popup.sessions": "Sessions",
    "mapa.popup.breakdown": "Breakdown",
    "mapa.popup.breakdownValue": "{red} red · {yellow} yellow · {green} green",
    "mapa.popup.criticalIndex": "Critical index",
    "mapa.popup.weakest": "Weakest competency",
    "mapa.popup.noData": "No data",
    "mapa.legend.aria": "Map legend",
    "mapa.legend.title": "Legend",
    "mapa.legend.global": "Global critical index",
    "mapa.legend.coordinatesNote":
      "Markers use approximate coordinates by corregimiento.",
    "mapa.level.critical": "Critical",
    "mapa.level.high": "High",
    "mapa.level.moderate": "Moderate",
    "mapa.level.low": "Low",
    "mapa.level.noData": "No data",
    "analytics.gate.eyebrow": "Institutional access",
    "analytics.gate.title": "Analytics center",
    "analytics.gate.copy":
      "Access the community impact dashboard with your authorized PIN.",
    "analytics.gate.pinLabel": "Access PIN",
    "analytics.gate.pinError":
      "Incorrect PIN. Verify your credentials and try again.",
    "analytics.gate.unlock": "Unlock dashboard",
    "analytics.gate.backLink": "Back to assessment",
    "analytics.header.eyebrow": "CCLAS · TELEMETRY",
    "analytics.header.title": "Community impact",
    "analytics.header.adminLink": "Operations Panel",
    "analytics.tabs.aria": "Analytics center views",
    "analytics.tabs.general": "General summary",
    "analytics.tabs.territorial": "Territorial analysis",
    "analytics.tabs.map": "Map",
    "analytics.tabs.mapDisabledTitle": "Map view unavailable",
    "analytics.source.live": "LIVE · Connected data",
    "analytics.source.demo": "DEMO · Manual simulation",
    "analytics.source.error": "API ERROR",
    "analytics.source.loading": "Loading data",
    "analytics.actions.simulate": "Simulate sample",
    "analytics.actions.simulateTitle":
      "Generate a simulated sample of 50 sessions",
    "analytics.actions.simulateAria": "Simulate sample of 50 sessions",
    "analytics.actions.restore": "Connect",
    "analytics.actions.restoreTitle": "Connect live data",
    "analytics.actions.restoreAria": "Connect live data",
    "analytics.actions.csvTitle": "Export data as CSV",
    "analytics.actions.csvAria": "Export CSV",
    "analytics.actions.excel": "Excel",
    "analytics.actions.excelTitle": "Export data as Excel",
    "analytics.actions.excelAria": "Export Excel",
    "analytics.actions.lock": "Lock",
    "analytics.actions.lockTitle": "Lock view",
    "analytics.actions.lockAria": "Lock view",
    "analytics.notice.syncing": "Syncing data…",
    "analytics.notice.offline": "Service unavailable: showing demo data.",
    "analytics.metrics.aria": "Key indicators",
    "analytics.metrics.totalSessions": "Total sessions",
    "analytics.metrics.cumulativeParticipation": "Cumulative participation",
    "analytics.metrics.completionRate": "Completion rate",
    "analytics.metrics.completedOfTotal": "{completed} of {total} sessions",
    "analytics.metrics.abandonmentRate": "Abandonment rate",
    "analytics.metrics.abandonedCount": "{abandoned} incomplete sessions",
    "analytics.metrics.globalAverage": "Average overall score",
    "analytics.metrics.averageScorePercentage": "Average score (%)",
    "analytics.metrics.competencyAverage": "Competency average",
    "analytics.charts.aria": "Executive summary charts",
    "analytics.charts.competencyEyebrow": "Competencies",
    "analytics.charts.competencyTitle": "Average by competency",
    "analytics.charts.competencyAria":
      "Average percentage of the maximum score by competency",
    "analytics.charts.evolutionEyebrow": "Trend",
    "analytics.charts.evolutionTitle": "Evaluations and average score",
    "analytics.charts.evolutionAria":
      "Trend of completed evaluations and average score",
    "analytics.charts.now": "Now",
    "analytics.charts.average": "Average score",
    "analytics.charts.evaluations": "Completed evaluations",
    "analytics.charts.liveFewSessions":
      "LIVE: only {count} completed evaluations. The API provides aggregate totals without dates, so only one real point is shown instead of an invented curve.",
    "analytics.charts.liveAggregateOnly":
      "LIVE: the API provides a cumulative average, but no dated history; one real observation is shown.",
    "analytics.charts.liveNoSessions":
      "LIVE: no completed evaluations are available yet. No trend is shown; the API does not provide dated history.",
    "analytics.charts.demoNote":
      "DEMO: illustrative 12-period curve for presentation; it is not historical data.",
    "analytics.charts.apiError":
      "No verifiable data is available for this chart. Check the API connection.",
    "analytics.charts.loading": "Loading chart data…",
    "analytics.traffic.eyebrow": "Level distribution",
    "analytics.traffic.title": "Literacy traffic light",
    "analytics.traffic.completed": "{count} completed",
    "analytics.traffic.stackAria": "Proportional distribution of levels",
    "analytics.traffic.sessionsUnit": "sessions",
    "analytics.status.red.level": "Priority intervention",
    "analytics.status.red.hint": "Critical level",
    "analytics.status.red.tag": "Priority",
    "analytics.status.red.priority": "High priority",
    "analytics.status.yellow.level": "Needs reinforcement",
    "analytics.status.yellow.hint": "Developing",
    "analytics.status.yellow.tag": "Reinforcement",
    "analytics.status.yellow.priority": "Reinforcement",
    "analytics.status.green.level": "Autonomous",
    "analytics.status.green.hint": "Proficient",
    "analytics.status.green.tag": "Autonomous",
    "analytics.status.green.priority": "Follow-up",
    "analytics.funnel.eyebrow": "Participation flow",
    "analytics.funnel.title": "Participation funnel",
    "analytics.funnel.started": "Started sessions",
    "analytics.funnel.completed": "Completed sessions",
    "analytics.funnel.abandoned": "Abandoned sessions",
    "analytics.competencies.eyebrow": "Assessed competencies",
    "analytics.competencies.title": "Results by literacy competency",
    "analytics.competencies.colArea": "Area",
    "analytics.competencies.colCompetency": "Competency",
    "analytics.competencies.colProgress": "Progress",
    "analytics.competencies.colScore": "Score",
    "analytics.competencies.colStatus": "Status",
    "analytics.competency.c1": "Visual signs",
    "analytics.competency.c2": "Reading comprehension",
    "analytics.competency.c3": "Mobile icon usage",
    "analytics.competency.c4": "Cybersecurity",
    "analytics.competency.status.priority": "Priority",
    "analytics.competency.status.reinforcement": "Reinforcement",
    "analytics.competency.status.stable": "Stable",
    "analytics.actionsPanel.eyebrow": "Priority actions",
    "analytics.actionsPanel.title": "Recommended action plan",
    "analytics.actionsPanel.item1Title": "Prioritize {name} ({code})",
    "analytics.actionsPanel.item1Body":
      "Design a focused workshop as this competency shows the lowest relative progress.",
    "analytics.actionsPanel.item2TitleOne":
      "Deploy facilitators in 1 priority intervention zone",
    "analytics.actionsPanel.item2TitleMany":
      "Deploy facilitators in {count} priority intervention zones",
    "analytics.actionsPanel.item2TitleNone":
      "Deploy facilitators in priority intervention zones",
    "analytics.actionsPanel.item2Body":
      "Focus in-person support where the traffic light indicates priority intervention.",
    "analytics.actionsPanel.item3Title":
      "Reduce the {rate}% abandonment rate",
    "analytics.actionsPanel.item3Body":
      "Enable reminders and early follow-up to recover incomplete sessions.",
    "analytics.zones.eyebrow": "Intervention zones",
    "analytics.zones.title": "Territorial breakdown",
    "analytics.zones.colZone": "Zone",
    "analytics.zones.colSessions": "Sessions",
    "analytics.zones.colCriticalIndex": "Critical index",
    "analytics.zones.colScore": "Score",
    "analytics.zones.colStatus": "Status",
    "analytics.zones.colPriority": "Priority",
    "analytics.zones.onlyWithData": "Only zones with data",
    "analytics.map.eyebrow": "Territorial coverage",
    "analytics.map.title": "Coverage map",
    "analytics.map.country": "Panama",
    "analytics.map.popupStats":
      "{total} sessions · Critical index: {index}%",
    "analytics.map.popupStatus": "Status: {status}",
    "intelligence.dashboardAria": "Analysis and intelligence dashboard",
    "intelligence.source.live": "LIVE · Connected data",
    "intelligence.source.demo": "DEMO · Manual simulation",
    "intelligence.source.error": "API ERROR",
    "intelligence.source.loading": "Loading data",
    "intelligence.source.apiError": "Could not load intelligence data",
    "intelligence.source.retry": "Retry",
    "intelligence.insights.aria":
      "Priority findings and recommendations",
    "intelligence.insights.eyebrow": "Operational summary",
    "intelligence.insights.title":
      "Priority findings and recommendations",
    "intelligence.insights.globalIndex": "Global critical index: {index}%",
    "intelligence.alert.empty":
      "Insufficient territorial records to estimate the critical vulnerability index.",
    "intelligence.alert.noCritical":
      "No critical sessions recorded in the current period. The zone with the lowest relative average is {zone} ({score} / 9); preventive follow-up is recommended.",
    "intelligence.alert.criticalLabel": "Priority attention:",
    "intelligence.alert.criticalText":
      "Zone {zone} ({code}) has a critical index of {index}%. Urgent deployment of a Cybersecurity educational campaign is recommended.",
    "intelligence.kioskInsight.outlierTitle":
      "Variation detected at access point",
    "intelligence.kioskInsight.topTitle":
      "Access point with highest result variation",
    "intelligence.kioskInsight.bodyPrefix":
      "Shows a Cybersecurity (C4) variation of ",
    "intelligence.kioskInsight.bodyMiddle":
      ", with a common response range between ",
    "intelligence.kioskInsight.bodyRange": "{p25} and {p75} pts",
    "intelligence.kioskInsight.assistedRec":
      " Enabling assisted mode at this point is recommended to bridge digital gaps.",
    "intelligence.c4Summary.title":
      "Overall consistency in Cybersecurity (C4)",
    "intelligence.c4Summary.bodyPrefix": "Detected ",
    "intelligence.c4Summary.bodySuffix":
      " access point(s) with marked differences in results compared to the overall average ({avg} / 3.0 pts).",
    "intelligence.consistency.uniform": "Very uniform",
    "intelligence.consistency.consistent": "Consistent",
    "intelligence.consistency.highVariation": "High variation",
    "intelligence.zones.aria": "Zone vulnerability ranking",
    "intelligence.zones.eyebrow": "Territorial vulnerability index",
    "intelligence.zones.title": "Territorial priority by zone",
    "intelligence.zones.subtitle":
      "Ranked by the percentage of participants requiring priority support (Red). The leading zone is highlighted in red only when critical sessions exist.",
    "intelligence.zones.countPill": "{count} assessed zones",
    "intelligence.zones.colRank": "Rank",
    "intelligence.zones.colZone": "Zone",
    "intelligence.zones.colSessions": "Sessions (Red / Yellow / Green)",
    "intelligence.zones.colAvgScore": "Average score",
    "intelligence.zones.colCriticalIndex":
      "Critical index (% priority support)",
    "intelligence.zones.tagPriority": "PRIORITY",
    "intelligence.zones.tagFollowUp": "FOLLOW-UP",
    "intelligence.zones.codeLabel": "Code {code}",
    "intelligence.zones.empty": "No zone data is available.",
    "intelligence.zones.breakdown":
      "(Red: {red} · Yellow: {yellow} · Green: {green})",
    "intelligence.kiosks.aria":
      "Cybersecurity performance and consistency by kiosk",
    "intelligence.kiosks.eyebrow": "Access point performance",
    "intelligence.kiosks.title": "Cybersecurity (C4) results by kiosk",
    "intelligence.kiosks.subtitle":
      "Average Cybersecurity score, response consistency, and average completion time at each access point.",
    "intelligence.kiosks.avgPill":
      "Cybersecurity (C4) average: {avg} / 3",
    "intelligence.kiosks.colAccessPoint": "Access point",
    "intelligence.kiosks.colSessions": "Sessions",
    "intelligence.kiosks.colAvgC4": "Cybersecurity (C4) average",
    "intelligence.kiosks.colConsistency": "Result consistency",
    "intelligence.kiosks.colDuration": "Average duration",
    "intelligence.kiosks.colStatus": "Status",
    "intelligence.kiosks.zoneChannel": "Zone {code}",
    "intelligence.kiosks.webChannel": "Web Channel",
    "intelligence.kiosks.variationLine":
      "Variation: ±{stddev} pts ({label})",
    "intelligence.kiosks.rangeLine":
      "Common response range: {p25} to {p75} pts",
    "intelligence.kiosks.durationValue":
      "{avg} sec (±{stddev} sec variation)",
    "intelligence.kiosks.statusReview": "Review variation",
    "intelligence.kiosks.statusStable": "Stable",
    "intelligence.kiosks.empty": "No access point data is available.",
    "admin.dashboard.loading": "Loading dashboard statistics…",
    "admin.dashboard.error":
      "Could not load live dashboard statistics: {error}",
    "admin.dashboard.tryAgain": "Try again",
    "admin.dashboard.scope":
      "Statistics include completed assessments with saved results only.",
    "admin.dashboard.refresh": "Refresh data",
    "admin.dashboard.statsAria": "Assessment summary statistics",
    "admin.dashboard.totalSubmissions": "Total submissions",
    "admin.dashboard.totalSubmissionsHelp":
      "Completed assessments with saved results.",
    "admin.dashboard.averageScore": "Average score",
    "admin.dashboard.averageScoreHelp":
      "Mean percentage correct, based on each assessment’s question count.",
    "admin.dashboard.mostCommon": "Most common classification",
    "admin.dashboard.noData": "No data",
    "admin.dashboard.noCompletedToClassify":
      "No completed results to classify yet.",
    "admin.dashboard.completedCountOne": "1 completed assessment.",
    "admin.dashboard.completedCountMany": "{count} completed assessments.",
    "admin.dashboard.distributionTitle": "Classification distribution",
    "admin.dashboard.distributionSubtitle":
      "Counts and percentages of completed assessments with saved results.",
    "admin.dashboard.empty":
      "No completed assessments are available yet.",
    "admin.dashboard.class.red": "Red (Priority support)",
    "admin.dashboard.class.yellow": "Yellow (Developing)",
    "admin.dashboard.class.green": "Green (Solid level)",
    "admin.panel.eyebrow": "Operations",
    "admin.panel.title": "Operations Panel",
    "admin.panel.description":
      "Monitor auditing, backup status, and network configuration.",
    "admin.panel.navAria": "Operations navigation",
    "admin.panel.toAnalytics": "Open Analytics",
    "admin.panel.toMap": "Open Map",
    "admin.panel.backLink": "Back to assessment",
    "admin.panel.workspaceEyebrow": "Operations center",
    "admin.panel.badgeWorkspace": "Operations",
    "admin.panel.logout": "Log out",
    "admin.pages.audit.label": "Audit",
    "admin.pages.audit.title": "Audit log",
    "admin.pages.audit.description":
      "Latest administrative events recorded in the system.",
    "admin.pages.backup.label": "Backups",
    "admin.pages.backup.title": "Backup status",
    "admin.pages.backup.description":
      "Last known status of the most recent automatic backup.",
    "admin.pages.network.label": "Network",
    "admin.pages.network.title": "Network configuration",
    "admin.pages.network.description":
      "Allowed administrative networks and event mode.",
    "admin.ops.audit.loading": "Loading audit records…",
    "admin.ops.audit.error": "Could not load audit records: {error}",
    "admin.ops.audit.empty": "No audit events have been recorded.",
    "admin.ops.audit.retry": "Try again",
    "admin.ops.audit.colTimestamp": "Date",
    "admin.ops.audit.colEvent": "Event",
    "admin.ops.audit.colActor": "Actor",
    "admin.ops.audit.colIp": "Client IP",
    "admin.ops.audit.colPath": "Path",
    "admin.ops.audit.colStatus": "Status",
    "admin.ops.audit.colDetails": "Details",
    "admin.ops.audit.unknownActor": "System",
    "admin.ops.backup.loading": "Loading backup status…",
    "admin.ops.backup.error": "Could not load backup status: {error}",
    "admin.ops.backup.retry": "Try again",
    "admin.ops.backup.unavailable": "Backup status is unavailable.",
    "admin.ops.backup.status.ok": "OK",
    "admin.ops.backup.status.success": "OK",
    "admin.ops.backup.status.failed": "Failed",
    "admin.ops.backup.status.unavailable": "Unavailable",
    "admin.ops.network.loading": "Loading network configuration…",
    "admin.ops.network.error":
      "Could not load network configuration: {error}",
    "admin.ops.network.retry": "Try again",
    "admin.ops.network.readOnly":
      "Read-only: the superadmin role is required to change network configuration.",
    "admin.ops.network.allowedCidrs": "Authorized networks",
    "admin.ops.network.eventMode": "Event mode",
    "admin.ops.network.eventMode.lan_offline": "Offline LAN",
    "admin.ops.network.eventMode.corporate_lan": "Corporate LAN",
    "admin.ops.network.eventMode.public_domain": "Public domain",
    "admin.ops.network.source": "Source",
    "admin.ops.network.source.env_default": "Environment defaults",
    "admin.ops.network.source.database": "Database",
    "admin.ops.network.clientIp": "Client IP",
    "admin.ops.network.suggestedCidr": "Suggested CIDR",
    "admin.ops.network.noSuggestion": "Unavailable",
    "admin.ops.network.addCurrentNetwork": "Add my current network",
    "admin.ops.network.alreadyPresent": "The current network is already in the list.",
    "admin.ops.network.quickEyebrow": "Network access",
    "admin.ops.network.quickTitle": "Quick network detection",
    "admin.ops.network.lanChecking": "Looking for an active LAN interface…",
    "admin.ops.network.lanUnavailable":
      "No active IPv4 LAN interface was detected on the server.",
    "admin.ops.network.lanError":
      "Could not read /lan-info.json ({error}).",
    "admin.ops.network.lanAuthorized": "Current Wi-Fi network is already authorized",
    "admin.ops.network.networkName": "Network name",
    "admin.ops.network.quickNameDefault": "Corporate Wi-Fi / Room",
    "admin.ops.network.authorizeCurrent": "+ Authorize this network",
    "admin.ops.network.addHotspot": "+ Field hotspot (10.42.0.0/24)",
    "admin.ops.network.hotspotPresent": "The field hotspot is already authorized.",
    "admin.ops.network.hotspotName": "Field hotspot",
    "admin.ops.network.system": "System",
    "admin.ops.network.currentWifi": "Current Wi-Fi",
    "admin.ops.network.currentConnection": "Your connection",
    "admin.ops.network.systemName.localServer": "Local server",
    "admin.ops.network.systemName.localhostIpv6": "IPv6 localhost",
    "admin.ops.network.systemName.docker": "Docker internal network",
    "admin.ops.network.systemName.hotspot": "Field hotspot",
    "admin.ops.network.remove": "Remove",
    "admin.ops.network.removeNamed": "Remove {name}",
    "admin.ops.network.empty": "No networks are authorized yet.",
    "admin.ops.network.lockoutTooltip":
      "You cannot remove the only network authorizing your current admin connection.",
    "admin.ops.network.manualTitle": "Add a network manually",
    "admin.ops.network.manualNamePlaceholder": "GBM Room Wi-Fi",
    "admin.ops.network.ipOrCidr": "IP address or subnet",
    "admin.ops.network.addManual": "Add network",
    "admin.ops.network.manualHelp":
      "An IPv4 address without a mask is added as a /24 subnet.",
    "admin.ops.network.save": "Save configuration",
    "admin.ops.network.saving": "Saving…",
    "admin.ops.network.saved": "Configuration updated.",
    "admin.ops.network.invalidEmpty": "Add at least one CIDR network.",
    "admin.ops.network.errorSave": "Could not save: {error}",
    "scoringGuide.button": "Scoring Guide",
    "scoringGuide.aria": "Open the scoring guide",
    "scoringGuide.close": "Close the scoring guide",
    "scoringGuide.eyebrow": "CCLAS · SCORING",
    "scoringGuide.title": "How the CCLAS score is calculated",
    "scoringGuide.subtitle":
      "A simple, visual explanation of how each answer becomes a final result.",
    "scoringGuide.totalLabel": "Total score",
    "scoringGuide.points": "{points} points",
    "scoringGuide.totalAria":
      "Total of 9 points split across four competencies",
    "scoringGuide.max": "Max {max}",
    "scoringGuide.competenciesTitle": "How each competency adds up",
    "scoringGuide.competenciesNote":
      "Each competency is worth a fixed number of points. Together they add up to 9.",
    "scoringGuide.c1.hint": "Recognizing common signs and symbols",
    "scoringGuide.c2.hint": "Understanding short sentences",
    "scoringGuide.c3.hint": "Using mobile phone icons",
    "scoringGuide.c4.hint": "Staying safe online",
    "scoringGuide.semaphoreTitle": "What each traffic-light level means",
    "scoringGuide.level.red": "Red",
    "scoringGuide.level.yellow": "Yellow",
    "scoringGuide.level.green": "Green",
    "scoringGuide.level.red.range": "0 – 3 points",
    "scoringGuide.level.yellow.range": "4 – 6 points",
    "scoringGuide.level.green.range": "7 – 9 points",
    "scoringGuide.level.red.desc":
      "Needs priority support. Free courses and guided practice are recommended.",
    "scoringGuide.level.yellow.desc":
      "On the right track. A little more practice will strengthen these skills.",
    "scoringGuide.level.green.desc":
      "Solid, independent level. The person can handle everyday reading and digital tasks.",
    "scoringGuide.questionsTitle": "13 questions, normalized to 9 points",
    "scoringGuide.questionsNote":
      "The game asks 13 questions across four skills. Answers are automatically scaled to the 9-point total, and the server validates every result before it is saved.",
    "scoringGuide.flow.questions": "13 questions",
    "scoringGuide.flow.scale": "9-point scale",
    "scoringGuide.flow.server": "Server-validated",
  },
};

export function getSavedLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved === "es" || saved === "en") return saved;
  } catch {
    // Ignore storage access errors
  }
  return "en";
}

export function translate(language, key, values = {}) {
  const lang = language === "en" ? "en" : "es";
  const globalMessages =
    typeof window !== "undefined" && window.MESSAGES ? window.MESSAGES : null;
  const template =
    globalMessages?.[lang]?.[key] ??
    FALLBACK_MESSAGES[lang]?.[key] ??
    globalMessages?.es?.[key] ??
    FALLBACK_MESSAGES.es?.[key] ??
    key;
  return String(template).replace(/\{(\w+)\}/g, (match, name) =>
    values[name] == null ? match : String(values[name]),
  );
}

export function applyLanguage(nextLanguage) {
  const normalized = nextLanguage === "en" ? "en" : "es";
  try {
    localStorage.setItem(LANGUAGE_KEY, normalized);
  } catch {
    // Ignore storage quota / private mode errors
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = normalized;
    document.title = translate(normalized, "app.title");
  }
  if (
    typeof window !== "undefined" &&
    typeof window.setLanguage === "function"
  ) {
    window.setLanguage(normalized);
  } else if (
    typeof window !== "undefined" &&
    typeof window.dispatchEvent === "function"
  ) {
    window.dispatchEvent(
      new CustomEvent(LANGUAGE_EVENT, { detail: { language: normalized } }),
    );
  }
  return normalized;
}

export function useI18n() {
  const [language, setLanguageState] = useState(getSavedLanguage);

  useEffect(() => {
    const syncFromRuntime = (event) => {
      if (event?.type === "storage" && event.key && event.key !== LANGUAGE_KEY) {
        return;
      }
      const next =
        event?.detail?.language === "en" || event?.detail?.language === "es"
          ? event.detail.language
          : getSavedLanguage();
      setLanguageState(next);
      if (typeof document !== "undefined") {
        document.documentElement.lang = next;
      }
    };

    window.addEventListener(LANGUAGE_EVENT, syncFromRuntime);
    window.addEventListener("storage", syncFromRuntime);
    return () => {
      window.removeEventListener(LANGUAGE_EVENT, syncFromRuntime);
      window.removeEventListener("storage", syncFromRuntime);
    };
  }, []);

  const changeLanguage = useCallback((nextLanguage) => {
    const updated = applyLanguage(nextLanguage);
    setLanguageState(updated);
    return updated;
  }, []);

  const t = useCallback(
    (key, values = {}) => translate(language, key, values),
    [language],
  );

  return { language, setLanguage: changeLanguage, t };
}

export function LanguageSelector({ className = "", variant = "dark" }) {
  const { language, setLanguage, t } = useI18n();

  return (
    <div
      className={`cclas-lang-selector ${variant === "light" ? "is-light" : ""} ${className}`.trim()}
      role="group"
      aria-label={t("language.group")}
    >
      <button
        type="button"
        data-language="es"
        aria-label={t("language.spanish")}
        aria-pressed={language === "es"}
        onClick={() => setLanguage("es")}
      >
        ES
      </button>
      <button
        type="button"
        data-language="en"
        aria-label={t("language.english")}
        aria-pressed={language === "en"}
        onClick={() => setLanguage("en")}
      >
        EN
      </button>
    </div>
  );
}
