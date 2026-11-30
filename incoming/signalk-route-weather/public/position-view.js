'use strict'

function installPositionTranslations() {
  for (const [language, label] of Object.entries({ de: 'Seite {current} von 3', gb: 'Page {current} of 3', nl: 'Pagina {current} van 3', fr: 'Page {current} sur 3' })) {
    translations[language]['Page label'] = label
  }
  const keys = ['Position forecast', 'Select position waypoint', 'Open position forecast', 'Choose position on page one',
    'Refresh position forecast', 'Position forecast explanation', 'AvNav address', 'Use AvNav address', 'Enter AvNav address',
    'AvNav single route expected', 'Wind speed', 'Wind direction', 'Temperature', 'Air pressure', 'Conditions',
    'Position forecast loading', 'Position forecast cached', 'Position forecast ready', 'Position forecast empty',
    'Position waypoint', 'Point missing GRIB', 'Point missing provider', 'Position forecast offline']
  const values = {
    de: ['Wetter an einer Position', 'Positionsvorhersage: Wegpunktnummer in der Tabelle anklicken.', 'Vorhersage öffnen →', 'Wegpunkt auf Seite 1 wählen',
      'Positionswetter laden / aktualisieren', 'Alle verfügbaren Wettergrößen des gewählten Anbieters. Zeiten entsprechen den gelieferten Vorhersageschritten, angezeigt in Ortszeit des Geräts. Fehlende Einzelwerte: —.',
      'AvNav-Adresse mit Port', 'Adresse übernehmen', 'Bitte zuerst die AvNav-Adresse mit Port eintragen und übernehmen.',
      'AvNav-Datei enthält nicht genau eine Route. Bitte die GPX-Auswahl verwenden.', 'Windstärke', 'Windrichtung', 'Temperatur', 'Luftdruck', 'Wetterbeschreibung',
      'Positionsvorhersage wird geladen …', 'Gespeicherte Werte vom {date}. Zusatzgrößen können in diesem Lauf fehlen.', 'Geladen am {date} · {count} Vorhersagezeitpunkte.', 'Keine Werte für diese Position verfügbar.',
      'Positionsvorhersage: {name} · {coordinates}', 'Bitte auf Seite 1 eine GRIB-Datei auswählen.', 'Bitte auf Seite 1 einen Wetteranbieter auswählen.', 'Offline: Für diese Position und Wetterquelle liegen keine gespeicherten Daten vor.'],
    gb: ['Weather at a position', 'Position forecast: click a waypoint name in the route table.', 'Open forecast →', 'Choose waypoint on page 1',
      'Load / refresh position weather', 'All available weather fields from the selected provider. Columns use the supplied forecast steps in device local time. Missing values: —.',
      'AvNav address including port', 'Use address', 'Enter and save the AvNav address including its port first.', 'AvNav file must contain exactly one route. Use the GPX picker instead.',
      'Wind speed', 'Wind direction', 'Temperature', 'Air pressure', 'Conditions', 'Loading position forecast …', 'Saved values from {date}. Extra fields may be missing in this run.',
      'Loaded {date} · {count} forecast times.', 'No data available at this position.', 'Position forecast: {name} · {coordinates}', 'Select a GRIB file on page 1 first.', 'Select a weather provider on page 1 first.', 'Offline: no saved data for this position and weather source.'],
    nl: ['Weer op een positie', 'Positieverwachting: klik op een waypointnaam in de routetabel.', 'Verwachting openen →', 'Waypoint op pagina 1 kiezen',
      'Positieweer laden / vernieuwen', 'Alle beschikbare weervelden van de gekozen aanbieder. Kolommen volgen de geleverde tijdstappen in lokale apparaattijd. Ontbrekende waarden: —.',
      'AvNav-adres met poort', 'Adres gebruiken', 'Voer eerst het AvNav-adres met poort in en sla het op.', 'Het AvNav-bestand moet precies één route bevatten. Gebruik anders de GPX-keuze.',
      'Windsnelheid', 'Windrichting', 'Temperatuur', 'Luchtdruk', 'Weerbeschrijving', 'Positieverwachting laden …', 'Opgeslagen waarden van {date}. Extra velden kunnen ontbreken.',
      'Geladen op {date} · {count} tijdstappen.', 'Geen gegevens beschikbaar voor deze positie.', 'Positieverwachting: {name} · {coordinates}', 'Kies eerst een GRIB-bestand op pagina 1.', 'Kies eerst een weeraanbieder op pagina 1.', 'Offline: geen opgeslagen gegevens voor deze positie en weerbron.'],
    fr: ['Météo à une position', 'Prévision de position : cliquez sur un nom de waypoint dans le tableau.', 'Ouvrir la prévision →', 'Choisir un waypoint en page 1',
      'Charger / actualiser la météo', 'Tous les paramètres disponibles du fournisseur choisi. Les colonnes suivent les échéances fournies, en heure locale de l’appareil. Valeurs manquantes : —.',
      'Adresse AvNav avec port', 'Utiliser l’adresse', 'Saisissez et enregistrez d’abord l’adresse AvNav avec son port.', 'Le fichier AvNav doit contenir exactement une route. Utilisez sinon le choix GPX.',
      'Vitesse du vent', 'Direction du vent', 'Température', 'Pression atmosphérique', 'Conditions', 'Chargement de la prévision …', 'Valeurs enregistrées le {date}. Certains paramètres supplémentaires peuvent manquer.',
      'Chargé le {date} · {count} échéances.', 'Aucune donnée disponible à cette position.', 'Prévision : {name} · {coordinates}', 'Choisissez d’abord un fichier GRIB en page 1.', 'Choisissez d’abord un fournisseur en page 1.', 'Hors ligne : aucune donnée enregistrée pour cette position et cette source.']
  }
  for (const [language, labels] of Object.entries(values)) {
    Object.assign(translations[language], Object.fromEntries(keys.map((key, i) => [key, labels[i]])))
  }
  for (const [language, address, saved] of [
    ['de', 'Bitte auf Seite 3 unter AvNav die Adresse mit Port eintragen und übernehmen.', 'AvNav-Adresse gespeichert.'],
    ['gb', 'Enter and save the AvNav address including port on page 3 under AvNav.', 'AvNav address saved.'],
    ['nl', 'Voer op pagina 3 onder AvNav het adres met poort in en sla het op.', 'AvNav-adres opgeslagen.'],
    ['fr', 'Saisissez et enregistrez l’adresse avec le port en page 3, sous AvNav.', 'Adresse AvNav enregistrée.']
  ]) Object.assign(translations[language], { 'Enter AvNav address': address, 'AvNav address saved': saved })
  installWaypointWeatherTranslations()
  installPointHistoryTranslations()
}

function installWaypointWeatherTranslations() {
  const keys = ['Waypoint weather over time', 'Waypoint weather heading', 'Waypoint identity', 'Point provider label', 'Choose point provider', 'Choose point GRIB',
    'Download waypoint weather', 'Update waypoint weather', 'Point explicit download', 'Point retrieved', 'Point evaluated', 'Point download running',
    'Point download failed', 'Point offline', 'Unit', 'No unit supplied', 'Page one', 'Page two', 'Page three', 'Direct page navigation', 'Point provider result']
  const labels = {
    de: ['Wegpunktwetter über Zeit', 'Wetter an Wegpunkt {waypoint}', 'Wegpunkt {waypoint}', 'Provider:', 'Provider für Wegpunktwetter wählen', 'GRIB-Datei für diesen Wegpunkt wählen',
      'Wegpunktwetter downloaden', 'Wegpunktwetter aktualisieren', 'Provider für diesen Wegpunkt auswählen und den Download starten.', 'Abgerufen am {date} · {count} Vorhersagezeitpunkte.',
      'GRIB ausgewertet am {date} · {count} Vorhersagezeitpunkte.', 'Wegpunktwetter wird abgerufen …', 'Wegpunktwetter konnte nicht geladen werden: {error}', 'Offline: Neuer Wetterabruf nicht möglich. Es werden keine alten Daten eingeblendet.',
      'Einheit', 'Keine Einheit vom Anbieter geliefert', 'Seite 1', 'Seite 2', 'Seite 3', 'Seite direkt wählen', 'Provider: {name}'],
    gb: ['Waypoint weather over time', 'Weather at waypoint {waypoint}', 'Waypoint {waypoint}', 'Provider:', 'Choose a waypoint weather provider', 'Choose a GRIB for this waypoint',
      'Download waypoint weather', 'Update waypoint weather', 'Choose a provider for this waypoint and start the download.', 'Retrieved {date} · {count} forecast times.',
      'GRIB evaluated {date} · {count} forecast times.', 'Retrieving waypoint weather …', 'Could not load waypoint weather: {error}', 'Offline: a new forecast cannot be retrieved. Old data will not be displayed.',
      'Unit', 'No unit supplied by the provider', 'Page 1', 'Page 2', 'Page 3', 'Go directly to a page', 'Provider: {name}'],
    nl: ['Waypointweer door de tijd', 'Weer op waypoint {waypoint}', 'Waypoint {waypoint}', 'Provider:', 'Kies een aanbieder voor waypointweer', 'Kies een GRIB voor dit waypoint',
      'Waypointweer downloaden', 'Waypointweer vernieuwen', 'Kies een aanbieder voor dit waypoint en start de download.', 'Opgehaald op {date} · {count} tijdstappen.',
      'GRIB verwerkt op {date} · {count} tijdstappen.', 'Waypointweer ophalen …', 'Waypointweer kon niet geladen worden: {error}', 'Offline: geen nieuwe verwachting beschikbaar. Oude gegevens worden niet getoond.',
      'Eenheid', 'Geen eenheid door de aanbieder geleverd', 'Pagina 1', 'Pagina 2', 'Pagina 3', 'Direct naar een pagina', 'Provider: {name}'],
    fr: ['Météo du waypoint dans le temps', 'Météo au waypoint {waypoint}', 'Waypoint {waypoint}', 'Fournisseur :', 'Choisir le fournisseur du waypoint', 'Choisir un GRIB pour ce waypoint',
      'Télécharger la météo du waypoint', 'Actualiser la météo du waypoint', 'Choisissez un fournisseur pour ce waypoint puis lancez le téléchargement.', 'Consulté le {date} · {count} échéances.',
      'GRIB analysé le {date} · {count} échéances.', 'Chargement de la météo du waypoint …', 'Impossible de charger la météo : {error}', 'Hors ligne : aucune nouvelle prévision ne peut être récupérée. Les anciennes données ne sont pas affichées.',
      'Unité', 'Unité non fournie', 'Page 1', 'Page 2', 'Page 3', 'Accéder directement à une page', 'Fournisseur : {name}']
  }
  for (const [language, values] of Object.entries(labels)) Object.assign(translations[language], Object.fromEntries(keys.map((key, index) => [key, values[index]])))
}

function resetPositionForecast(clearSelection = true) {
  const wasLoading = state.pointLoading === state.pointRequestId
  state.pointRequestId += 1
  state.pointEntry = null
  state.pointError = ''
  state.pointLoading = null
  state.pointMarkedColumn = null
  state.pointRuns = []
  state.pointRunId = ''
  state.pointRunListRequest += 1
  if (clearSelection) {
    state.pointSelection = null
    state.pointProvider = ''
    state.pointGribId = ''
  }
  state.pointSaveError = ''
  if (wasLoading) {
    showWeatherProgress('Point selection changed', {}, null, null, true)
    showDownloadSize(null)
    updateGribControls()
  }
  renderPositionForecast()
}

function selectPositionWaypoint(point, index) {
  resetPositionForecast()
  state.pointSelection = { point: { ...point }, index, routeId: state.selectedRoute.id, routeName: state.selectedRoute.name }
  document.querySelectorAll('[data-position-index]').forEach((button) => {
    const selected = Number(button.dataset.positionIndex) === index
    button.setAttribute('aria-pressed', String(selected))
    button.closest('tr')?.classList.toggle('is-position-waypoint', selected)
  })
  renderPositionForecast()
}

function positionWaypointNumber() {
  return state.pointSelection ? String(state.pointSelection.index + 1).padStart(3, '0') : '—'
}

function renderPositionProviderChoices() {
  const picker = document.getElementById('point-provider-select')
  picker.replaceChildren(new Option(t('Choose point provider'), ''), ...state.weatherProviders.map((provider) => {
    const option = new Option(providerOptionLabel(provider), provider.id)
    option.disabled = provider.available === false
    return option
  }))
  picker.value = state.pointProvider
  const local = state.pointProvider === LOCAL_GRIB
  const grib = document.getElementById('point-grib-select')
  document.getElementById('point-grib-label').hidden = !local
  grib.hidden = !local
  grib.replaceChildren(new Option(t('Choose point GRIB'), ''), ...state.gribLibrary.files.map((file) => new Option(file.name, file.id)))
  grib.value = state.pointGribId
}

function renderPositionForecast() {
  const selection = state.pointSelection
  const waypoint = positionWaypointNumber()
  const headingText = t('Waypoint weather heading', { waypoint })
  document.getElementById('point-heading').textContent = headingText
  document.getElementById('open-point-forecast').disabled = !selection
  const location = document.getElementById('point-location')
  location.replaceChildren()
  if (selection) {
    const route = document.createElement('strong')
    route.className = 'point-route-name'
    route.textContent = selection.routeName
    const badge = document.createElement('strong')
    badge.className = 'point-waypoint-badge'
    badge.textContent = t('Waypoint identity', { waypoint })
    location.append(route, badge)
    if (selection.point.name && selection.point.name.replace(/^0+/, '') !== String(selection.index + 1)) {
      const name = document.createElement('span')
      name.textContent = selection.point.name
      location.append(name)
    }
  } else location.textContent = t('Select position waypoint')
  renderPositionProviderChoices()
  renderSavedPointRuns()
  const loading = state.pointLoading === state.pointRequestId
  const gribFile = state.gribLibrary.files.find((file) => file.id === state.pointGribId)
  const action = document.getElementById('refresh-point-forecast')
  action.disabled = !selection || !state.pointProvider || (state.pointProvider === LOCAL_GRIB && !gribFile) || loading
  action.textContent = t(state.pointProvider === LOCAL_GRIB ? 'Evaluate GRIB' : state.pointEntry ? 'Update waypoint weather' : 'Download waypoint weather')
  const table = document.getElementById('point-forecast-table')
  table.tHead.replaceChildren()
  table.tBodies[0].replaceChildren()
  const entry = state.pointEntry
  const status = document.getElementById('point-forecast-status')
  document.getElementById('point-table-wrap').hidden = !entry
  document.getElementById('point-explanation').hidden = !entry
  const providerResult = document.getElementById('point-provider')
  providerResult.hidden = !entry
  providerResult.textContent = ''
  if (!entry) {
    status.textContent = loading ? t('Point download running') : state.pointError || (selection ? t('Point explicit download') : t('Select position waypoint'))
    return
  }
  const provider = state.weatherProviders.find((item) => item.id === entry.provider)
  providerResult.textContent = t('Point provider result', { name: entry.provider === LOCAL_GRIB ? `${t('Own GRIB file')}: ${entry.gribName}` : provider?.label || entry.provider })
  const data = RouteTools.positionForecast(entry.records, entry.marine)
  const heading = document.createElement('tr')
  for (const label of [headingText, t('Unit')]) {
    const cell = document.createElement('th')
    cell.scope = 'col'
    cell.textContent = label
    heading.append(cell)
  }
  for (const [index, column] of data.columns.entries()) {
    const cell = document.createElement('th')
    cell.scope = 'col'
    cell.dataset.pointColumn = String(index)
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'point-time-button'
    button.dataset.pointColumn = String(index)
    button.setAttribute('aria-pressed', String(state.pointMarkedColumn === index))
    const time = document.createElement('span')
    time.className = 'point-time'
    time.textContent = new Intl.DateTimeFormat(LOCALES[state.language], { hour: '2-digit', minute: '2-digit' }).format(column.time)
    const date = document.createElement('span')
    date.className = 'point-date'
    date.textContent = new Intl.DateTimeFormat(LOCALES[state.language], { day: '2-digit', month: '2-digit', year: 'numeric', timeZoneName: 'short' }).format(column.time)
    button.append(time, date)
    cell.append(button)
    heading.append(cell)
  }
  table.tHead.append(heading)
  for (const field of data.rows) {
    const row = document.createElement('tr')
    const name = document.createElement('th')
    name.scope = 'row'
    const extra = field.key.startsWith('extras.') ? EXTRA_FIELDS[field.key.slice(7)] : null
    const unit = extra?.[1] || field.unit
    name.textContent = t(extra?.[0] || field.label)
    const unitCell = document.createElement('td')
    unitCell.className = 'point-unit'
    unitCell.textContent = unit || '—'
    if (!unit) unitCell.title = t('No unit supplied')
    row.append(name, unitCell)
    for (const [index, column] of data.columns.entries()) {
      const cell = document.createElement('td')
      cell.dataset.pointColumn = String(index)
      let value = column.values[field.key]
      if (field.key === 'extras.visibility' && typeof value === 'number') value /= 1852
      cell.textContent = typeof value === 'number' ? new Intl.NumberFormat(LOCALES[state.language], { maximumFractionDigits: 1 }).format(value) : value ?? '—'
      row.append(cell)
    }
    table.tBodies[0].append(row)
  }
  status.textContent = t(entry.provider === LOCAL_GRIB ? 'Point evaluated' : 'Point retrieved', { date: formatDateTime(new Date(entry.retrievedAt)), count: data.columns.length })
  if (state.pointSaveError) status.textContent += ` ${state.pointSaveError}`
  if (entry.marineError) status.textContent += ` ${t('Marine data unavailable')}: ${entry.marineError}`
  markPositionColumn(state.pointMarkedColumn, false)
}

function markPositionColumn(index, toggle = true) {
  state.pointMarkedColumn = toggle && state.pointMarkedColumn === index ? null : index
  for (const cell of document.getElementById('point-forecast-table').querySelectorAll('[data-point-column]')) {
    const selected = Number(cell.dataset.pointColumn) === state.pointMarkedColumn
    cell.classList.toggle('point-column-selected', selected)
    if (cell.tagName === 'BUTTON') cell.setAttribute('aria-pressed', String(selected))
  }
}

async function downloadPositionForecast() {
  const selection = state.pointSelection
  const provider = state.pointProvider
  const gribId = state.pointGribId
  const gribFile = state.gribLibrary.files.find((file) => file.id === gribId)
  if (!selection || !provider || (provider === LOCAL_GRIB && !gribFile) || state.pointLoading === state.pointRequestId) return
  if (elements['refresh-button'].classList.contains('is-loading')) {
    state.pointError = t('Weather request busy')
    renderPositionForecast()
    return
  }
  const request = ++state.pointRequestId
  state.pointEntry = null
  state.pointRunId = ''
  state.pointError = ''
  state.pointMarkedColumn = null
  state.pointSaveError = ''
  if (state.internetOnline === false && provider !== LOCAL_GRIB) {
    state.pointError = t('Point offline')
    pointProgress('error', 0, null, state.pointError)
    renderPositionForecast()
    return
  }
  state.pointLoading = request
  let downloadedBytes = 0
  pointProgress(provider === LOCAL_GRIB ? 'processing' : 'preparing', 0, null)
  updateGribControls()
  renderPositionForecast()
  const fields = availableExtras(provider, gribId)
  const marineFields = provider === LOCAL_GRIB ? LOCAL_MARINE_EXTRAS : MARINE_EXTRAS
  try {
    const entry = await loadForecastForPoint(selection.point, provider, state.weatherRequestId, {
      atmosphere: fields.filter((field) => !marineFields.includes(field)), marine: fields.filter((field) => marineFields.includes(field))
    }, (bytes, event) => {
      if (request !== state.pointRequestId) return
      downloadedBytes = bytes
      pointProgress(event?.phase || 'download', bytes, event?.percent ?? null)
    }, false, gribId)
    if (request !== state.pointRequestId || selection !== state.pointSelection || provider !== state.pointProvider || gribId !== state.pointGribId) return
    if (entry.error) throw new Error(entry.error)
    if (!RouteTools.positionForecast(entry.records, entry.marine).columns.length) throw new Error(t('Position forecast empty'))
    state.pointEntry = { ...entry, retrievedAt: Date.now(), gribName: gribFile?.name }
    pointProgress('saving', downloadedBytes, null)
    try {
      const saved = await postJson(`${PLUGIN_API}/point-runs`, { ...state.pointEntry, context: pointRunContext() })
      if (request !== state.pointRequestId) return
      state.pointEntry = saved
      state.pointRunListRequest += 1
      state.pointRunId = saved.id
      state.pointRuns = [{ id: saved.id, retrievedAt: saved.retrievedAt, gribName: saved.gribName }, ...state.pointRuns]
      pointProgress('complete', downloadedBytes, 100)
    } catch (error) {
      if (request !== state.pointRequestId) return
      state.pointSaveError = t('Point save failed', { error: error.message })
      pointProgress('error', downloadedBytes, null, state.pointSaveError)
    }
  } catch (error) {
    if (request === state.pointRequestId) {
      state.pointError = t('Point download failed', { error: error.message })
      pointProgress('error', downloadedBytes, null, state.pointError)
    }
  } finally {
    if (request === state.pointRequestId) {
      state.pointLoading = null
      updateGribControls()
      renderPositionForecast()
    }
  }
}

function bindPositionEvents() {
  document.getElementById('open-point-forecast').addEventListener('click', () => { setPage(2); window.scrollTo?.({ top: 0 }) })
  document.getElementById('choose-point-waypoint').addEventListener('click', () => { setPage(1); window.scrollTo?.({ top: 0 }) })
  document.getElementById('refresh-point-forecast').addEventListener('click', downloadPositionForecast)
  document.getElementById('point-provider-select').addEventListener('change', (event) => {
    state.pointProvider = event.target.value
    state.pointGribId = ''
    resetPositionForecast(false)
    refreshSavedPointRuns().catch((error) => { document.getElementById('point-forecast-status').textContent = error.message })
  })
  document.getElementById('point-grib-select').addEventListener('change', (event) => {
    state.pointGribId = event.target.value
    resetPositionForecast(false)
    refreshSavedPointRuns().catch((error) => { document.getElementById('point-forecast-status').textContent = error.message })
  })
  document.getElementById('point-run-select').addEventListener('change', (event) => loadSavedPointRun(event.target.value))
  document.getElementById('point-forecast-table').addEventListener('click', (event) => {
    const cell = event.target.closest('[data-point-column]')
    if (cell) markPositionColumn(Number(cell.dataset.pointColumn))
  })
  for (const button of document.querySelectorAll('[data-page-target]')) button.addEventListener('click', () => {
    setPage(Number(button.dataset.pageTarget))
    window.scrollTo?.({ top: 0 })
  })
}


function bindAvnavEvents() {
  document.getElementById('save-avnav').addEventListener('click', async () => {
    const button = document.getElementById('save-avnav')
    const status = document.getElementById('avnav-status')
    button.disabled = true
    try {
      const saved = await putJson(`${PLUGIN_API}/avnav`, { address: document.getElementById('avnav-address').value.trim() })
      state.avnavAddress = saved.address
      document.getElementById('avnav-address').value = saved.address
      status.textContent = t('AvNav address saved')
      if (state.routeSource === 'avnav') {
        state.routeListSequence = (state.routeListSequence || 0) + 1
        state.routeLoadPromise = null
        state.routes = []
        clearSelectedRoute(t('No suitable routes'))
        await loadRoutes()
      }
    } catch (error) { status.textContent = error.message } finally { button.disabled = false }
  })
}

async function refreshAvnavSettings() {
  const result = await getJson(`${PLUGIN_API}/avnav`)
  const input = document.getElementById('avnav-address')
  if (document.activeElement !== input) input.value = result.address
  state.avnavAddress = result.address
}

function installPointHistoryTranslations() {
  const keys = ['Saved point weather', 'Choose saved point weather', 'No saved point weather', 'Point saved loading', 'Point save failed',
    'Weather request busy', 'Point progress preparing', 'Point progress download', 'Point progress processing', 'Point progress saving', 'Point progress complete', 'Point run mismatch']
  const texts = {
    de: ['Abgerufenes Wetter', 'Gespeicherten Abruf wählen', 'Noch kein gespeicherter Abruf', 'Gespeicherter Wetterabruf wird geladen …', 'Wetter abgerufen, aber nicht gespeichert: {error}',
      'Es läuft bereits ein Wetterabruf. Bitte dessen Abschluss abwarten.', 'Wetterabruf wird vorbereitet …', 'Aktueller Dateidownload', 'Wetterdaten werden ausgewertet …', 'Wetterabruf wird gespeichert …', 'Wetterabruf abgeschlossen und gespeichert.', 'Der gespeicherte Abruf passt nicht zu Wegpunkt und Provider.'],
    gb: ['Retrieved weather', 'Choose a saved request', 'No saved request yet', 'Loading saved weather …', 'Weather retrieved but not saved: {error}',
      'Another weather request is running. Wait for it to finish.', 'Preparing weather request …', 'Current file download', 'Processing weather …', 'Saving weather request …', 'Weather request completed and saved.', 'The saved request does not match this waypoint and provider.'],
    nl: ['Opgehaald weer', 'Opgeslagen aanvraag kiezen', 'Nog geen opgeslagen aanvraag', 'Opgeslagen weer laden …', 'Weer opgehaald maar niet opgeslagen: {error}',
      'Er loopt al een weeraanvraag. Wacht tot deze klaar is.', 'Weeraanvraag voorbereiden …', 'Huidige download', 'Weergegevens verwerken …', 'Weeraanvraag opslaan …', 'Weeraanvraag voltooid en opgeslagen.', 'De opgeslagen aanvraag hoort niet bij dit waypoint en deze aanbieder.'],
    fr: ['Météo récupérée', 'Choisir une demande enregistrée', 'Aucune demande enregistrée', 'Chargement de la météo enregistrée …', 'Météo récupérée mais non enregistrée : {error}',
      'Une autre demande météo est en cours. Attendez sa fin.', 'Préparation de la demande …', 'Téléchargement actuel', 'Traitement de la météo …', 'Enregistrement de la demande …', 'Demande terminée et enregistrée.', 'La demande ne correspond pas à ce waypoint et ce fournisseur.']
  }
  for (const [language, values] of Object.entries(texts)) Object.assign(translations[language], Object.fromEntries(keys.map((key, index) => [key, values[index]])))
  for (const [language, text] of Object.entries({de:'Gespeicherter Wetterabruf geöffnet.',gb:'Saved weather opened.',nl:'Opgeslagen weer geopend.',fr:'Météo enregistrée affichée.'})) translations[language]['Point saved ready'] = text
  for (const [language, text] of Object.entries({de:'Auswahl geändert. Die vorherige Antwort wird nicht übernommen.',gb:'Selection changed. The previous response will not be used.',nl:'Selectie gewijzigd. Het vorige antwoord wordt niet gebruikt.',fr:'Sélection modifiée. La réponse précédente ne sera pas utilisée.'})) translations[language]['Point selection changed'] = text
}

function pointRunContext() {
  if (!state.pointSelection || !state.pointProvider) return null
  return { routeId: state.pointSelection.routeId, provider: state.pointProvider,
    latitude: state.pointSelection.point.latitude, longitude: state.pointSelection.point.longitude,
    gribId: state.pointProvider === LOCAL_GRIB ? state.pointGribId : '' }
}

function renderSavedPointRuns() {
  const picker = document.getElementById('point-run-select')
  const selected = state.pointRunId
  picker.replaceChildren(new Option(t(state.pointRuns.length ? 'Choose saved point weather' : 'No saved point weather'), ''),
    ...state.pointRuns.map((run) => new Option(new Intl.DateTimeFormat(LOCALES[state.language], { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(run.retrievedAt), run.id)))
  picker.value = selected
  picker.disabled = !state.pointSelection || !state.pointProvider || !state.pointRuns.length || state.pointLoading === state.pointRequestId || elements['refresh-button'].classList.contains('is-loading')
}

async function refreshSavedPointRuns() {
  const context = pointRunContext()
  if (!context || (context.provider === LOCAL_GRIB && !context.gribId)) return
  const request = ++state.pointRunListRequest
  const key = JSON.stringify(context)
    let runs
    try {
      runs = await getJson(`${PLUGIN_API}/point-runs?${new URLSearchParams(context)}`)
    } catch (error) {
      if (request !== state.pointRunListRequest || key !== JSON.stringify(pointRunContext())) return
      throw error
    }
  if (request !== state.pointRunListRequest || key !== JSON.stringify(pointRunContext())) return
  state.pointRuns = runs
  renderSavedPointRuns()
}

async function loadSavedPointRun(id) {
  const context = pointRunContext()
  if (!id || !context) return
  const request = ++state.pointRequestId
  state.pointLoading = request
  state.pointEntry = null
  state.pointError = ''
  state.pointSaveError = ''
  state.pointRunId = ''
  state.pointMarkedColumn = null
  renderPositionForecast()
  pointProgress('processing', 0, null, t('Point saved loading'))
  try {
    const entry = await getJson(`${PLUGIN_API}/point-runs/${encodeURIComponent(id)}`)
    if (request !== state.pointRequestId) return
    if (!entry.context || JSON.stringify(entry.context) !== JSON.stringify(context)) throw new Error(t('Point run mismatch'))
    state.pointEntry = entry
    state.pointRunId = entry.id
    showWeatherProgress(t('Point saved ready'), {}, null, null, true)
    showDownloadSize(null)
  } catch (error) {
    if (request === state.pointRequestId) {
      state.pointError = error.message
      pointProgress('error', 0, null, error.message)
    }
  } finally {
    if (request === state.pointRequestId) {
      state.pointLoading = null
      renderPositionForecast()
    }
  }
}

function pointProgress(phase, bytes, percent, message) {
  const labels = { preparing: 'Point progress preparing', download: 'Point progress download', processing: 'Point progress processing', saving: 'Point progress saving', complete: 'Point progress complete' }
  showWeatherProgress(message || labels[phase] || phase, {}, Number.isFinite(percent) ? 100 : null,
    Number.isFinite(percent) ? percent : null, phase === 'error')
  showDownloadSize(bytes)
  if (bytes === 0 && ['preparing', 'download'].includes(phase)) document.getElementById('weather-download-size').textContent = '0 kB'
}
