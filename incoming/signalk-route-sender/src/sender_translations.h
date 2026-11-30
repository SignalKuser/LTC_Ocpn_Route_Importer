#pragma once

#include <wx/string.h>

#include <cstddef>

namespace {

enum class Language { DE, NL, GB, FR };
constexpr const char* kLanguageCodes[] = {"DE", "NL", "GB", "FR"};

enum class Text {
  HelpTitle,
  Language,
  Cancel,
  HelpMissing,
  SaveLanguageFailed,
  ShortDescription,
  LongDescription,
  HttpLibraryWarning,
  MenuWarning,
  SendOne,
  SendMany,
  ConfigUnavailable,
  NoToken,
  NoConnection,
  ConnectionsDisabled,
  ConnectionInvalid,
  ConnectionAmbiguous,
  UnnamedRoute,
  RouteUnreadable,
  HttpUnavailable,
  TransferBusy,
  ConnectionSettings,
  RouteDetails,
  NoRoutes,
  Destination,
  RoutesToSend,
  Send,
  NoResult,
  Transferred,
  IdNotSaved,
  TransferCount,
  TransferTitle,
  TransferStartFailed,
  InvalidWaypoint,
  TooFewWaypoints,
  HttpClientFailed,
  TransferCancelled,
  HttpStatus,
  CheckToken,
  MissingId,
  NetworkError,
  TransferError,
  Count
};

// Order matches Language: DE, NL, GB, FR.
constexpr const char* kTranslations[][4] = {
  { // HelpTitle
    u8"Hilfe",
    u8"Help",
    u8"Help",
    u8"Aide",
  },
  { // Language
    u8"Sprache",
    u8"Taal",
    u8"Language",
    u8"Langue",
  },
  { // Cancel
    u8"Abbrechen",
    u8"Annuleren",
    u8"Cancel",
    u8"Annuler",
  },
  { // HelpMissing
    u8"Die Hilfedatei konnte nicht gelesen werden:",
    u8"Het helpbestand kon niet worden gelezen:",
    u8"The help file could not be read:",
    u8"Le fichier d’aide n’a pas pu être lu :",
  },
  { // SaveLanguageFailed
    u8"Die Spracheinstellung konnte nicht gespeichert werden.",
    u8"De taalinstelling kon niet worden opgeslagen.",
    u8"The language setting could not be saved.",
    u8"La langue n’a pas pu être enregistrée.",
  },
  { // ShortDescription
    u8"Vollständige OpenCPN-Routen an Signal K senden",
    u8"Volledige OpenCPN-routes naar Signal K sturen",
    u8"Send complete OpenCPN routes to Signal K",
    u8"Envoyer des routes OpenCPN complètes à Signal K",
  },
  { // LongDescription
    u8"Überträgt alle Wegpunkte einer ausgewählten OpenCPN-Route als Route an den eingerichteten Signal-K-Server.",
    u8"Stuurt alle waypoints van een geselecteerde OpenCPN-route als route naar de ingestelde Signal K-server.",
    u8"Transfers all waypoints of a selected OpenCPN route to the configured Signal K server as a route resource.",
    u8"Transfère tous les points de passage d’une route OpenCPN sélectionnée vers le serveur Signal K configuré, sous forme de ressource de route.",
  },
  { // HttpLibraryWarning
    u8"Die HTTP-Bibliothek konnte nicht initialisiert werden. Der Versand ist bis zur Behebung deaktiviert.",
    u8"De HTTP-bibliotheek kon niet worden geïnitialiseerd. Verzenden is uitgeschakeld totdat dit is verholpen.",
    u8"The HTTP library could not be initialised. Sending is disabled until this is resolved.",
    u8"La bibliothèque HTTP n’a pas pu être initialisée. L’envoi est désactivé jusqu’à la résolution du problème.",
  },
  { // MenuWarning
    u8"OpenCPN konnte den Routen-Menüpunkt nicht registrieren. Die Einstellungen bleiben verfügbar.",
    u8"OpenCPN kon de menuoptie voor routes niet registreren. De instellingen blijven beschikbaar.",
    u8"OpenCPN could not register the route menu item. The settings are still available.",
    u8"OpenCPN n’a pas pu enregistrer la commande du menu des routes. Les réglages restent disponibles.",
  },
  { // SendOne
    u8"Route an Signal K senden",
    u8"Route naar Signal K sturen",
    u8"Send route to Signal K",
    u8"Envoyer la route à Signal K",
  },
  { // SendMany
    u8"Routen an Signal K senden",
    u8"Routes naar Signal K sturen",
    u8"Send routes to Signal K",
    u8"Envoyer des routes à Signal K",
  },
  { // ConfigUnavailable
    u8"Die OpenCPN-Konfiguration ist nicht verfügbar.",
    u8"De OpenCPN-configuratie is niet beschikbaar.",
    u8"The OpenCPN configuration is unavailable.",
    u8"La configuration OpenCPN est indisponible.",
  },
  { // NoToken
    u8" [ohne Auth Token]",
    u8" [zonder Auth Token]",
    u8" [no Auth Token]",
    u8" [sans jeton d’authentification]",
  },
  { // NoConnection
    u8"Es ist keine Signal-K-Verbindung eingerichtet.",
    u8"Er is geen Signal K-verbinding ingesteld.",
    u8"No Signal K connection is configured.",
    u8"Aucune connexion Signal K n’est configurée.",
  },
  { // ConnectionsDisabled
    u8"Alle Signal-K-Verbindungen sind deaktiviert.",
    u8"Alle Signal K-verbindingen zijn uitgeschakeld.",
    u8"All Signal K connections are disabled.",
    u8"Toutes les connexions Signal K sont désactivées.",
  },
  { // ConnectionInvalid
    u8"Die gespeicherten Signal-K-Verbindungsdaten sind ungültig oder unvollständig.",
    u8"De opgeslagen Signal K-verbindingsgegevens zijn ongeldig of onvolledig.",
    u8"The saved Signal K connection details are invalid or incomplete.",
    u8"Les paramètres de connexion Signal K enregistrés sont invalides ou incomplets.",
  },
  { // ConnectionAmbiguous
    u8"Mehrere aktivierte Signal-K-Verbindungen kommen als Ziel infrage. Aktiviere nur die gewünschte Verbindung oder verwende Port 3000 eindeutig.",
    u8"Meerdere ingeschakelde Signal K-verbindingen kunnen als doel dienen. Schakel alleen de gewenste verbinding in of gebruik poort 3000 voor slechts één verbinding.",
    u8"More than one enabled Signal K connection could be used. Enable only the intended connection or use port 3000 for just one connection.",
    u8"Plusieurs connexions Signal K activées peuvent servir de destination. Activez uniquement la connexion souhaitée ou réservez le port 3000 à une seule connexion.",
  },
  { // UnnamedRoute
    u8"(Unbenannte Route)",
    u8"(Naamloze route)",
    u8"(Unnamed route)",
    u8"(Route sans nom)",
  },
  { // RouteUnreadable
    u8"Route konnte nicht gelesen werden.",
    u8"De route kon niet worden gelezen.",
    u8"The route could not be read.",
    u8"Impossible de lire la route.",
  },
  { // HttpUnavailable
    u8"Der HTTP-Versand ist nicht verfügbar.",
    u8"Verzenden via HTTP is niet beschikbaar.",
    u8"Sending over HTTP is unavailable.",
    u8"L’envoi par HTTP est indisponible.",
  },
  { // TransferBusy
    u8"Eine Routenübertragung läuft bereits.",
    u8"Er wordt al een route verzonden.",
    u8"A route transfer is already in progress.",
    u8"Un transfert de route est déjà en cours.",
  },
  { // ConnectionSettings
    u8"Einstellungen: OpenCPN > Optionen > Verbindungen.",
    u8"Instellingen: OpenCPN > Opties > Verbindingen.",
    u8"Settings: OpenCPN > Options > Connections.",
    u8"Réglages : OpenCPN > Options > Connexions.",
  },
  { // RouteDetails
    u8"%s (%zu Wegpunkte)",
    u8"%s (%zu waypoints)",
    u8"%s (%zu waypoints)",
    u8"%s (%zu points de passage)",
  },
  { // NoRoutes
    u8"In OpenCPN sind keine Routen mit mindestens zwei Wegpunkten vorhanden.",
    u8"In OpenCPN zijn geen routes met ten minste twee waypoints beschikbaar.",
    u8"OpenCPN has no routes with at least two waypoints.",
    u8"OpenCPN ne contient aucune route comportant au moins deux points de passage.",
  },
  { // Destination
    u8"Automatisch gewähltes Ziel: ",
    u8"Automatisch gekozen bestemming: ",
    u8"Automatically selected destination: ",
    u8"Destination sélectionnée automatiquement : ",
  },
  { // RoutesToSend
    u8"Zu sendende Routen",
    u8"Te verzenden routes",
    u8"Routes to send",
    u8"Routes à envoyer",
  },
  { // Send
    u8"Senden",
    u8"Verzenden",
    u8"Send",
    u8"Envoyer",
  },
  { // NoResult
    u8"kein Ergebnis",
    u8"geen resultaat",
    u8"no result",
    u8"aucun résultat",
  },
  { // Transferred
    u8"übertragen",
    u8"verzonden",
    u8"transferred",
    u8"transférée",
  },
  { // IdNotSaved
    u8" (Signal-K-ID konnte nicht lokal gespeichert werden)",
    u8" (Signal K-ID kon niet lokaal worden opgeslagen)",
    u8" (Signal K ID could not be saved locally)",
    u8" (impossible d’enregistrer localement l’identifiant Signal K)",
  },
  { // TransferCount
    u8"%zu von %zu Routen übertragen.\n",
    u8"%zu van %zu routes verzonden.\n",
    u8"Transferred %zu of %zu routes.\n",
    u8"%zu route(s) transférée(s) sur %zu.\n",
  },
  { // TransferTitle
    u8"Signal-K-Übertragung",
    u8"Signal K-overdracht",
    u8"Signal K transfer",
    u8"Transfert Signal K",
  },
  { // TransferStartFailed
    u8"Die Übertragung konnte nicht gestartet werden.",
    u8"De overdracht kon niet worden gestart.",
    u8"The transfer could not be started.",
    u8"Le transfert n’a pas pu démarrer.",
  },
  { // InvalidWaypoint
    u8"Wegpunkt %zu hat ungültige Koordinaten.",
    u8"Waypoint %zu heeft ongeldige coördinaten.",
    u8"Waypoint %zu has invalid coordinates.",
    u8"Les coordonnées du point de passage %zu sont invalides.",
  },
  { // TooFewWaypoints
    u8"Eine Signal-K-Route benötigt mindestens zwei gültige Wegpunkte.",
    u8"Een Signal K-route heeft ten minste twee geldige waypoints nodig.",
    u8"A Signal K route requires at least two valid waypoints.",
    u8"Une route Signal K doit comporter au moins deux points de passage valides.",
  },
  { // HttpClientFailed
    u8"Der HTTP-Client konnte nicht gestartet werden.",
    u8"De HTTP-client kon niet worden gestart.",
    u8"The HTTP client could not be started.",
    u8"Le client HTTP n’a pas pu démarrer.",
  },
  { // TransferCancelled
    u8"Übertragung abgebrochen.",
    u8"Overdracht geannuleerd.",
    u8"Transfer cancelled.",
    u8"Transfert annulé.",
  },
  { // HttpStatus
    u8"Signal K antwortete mit HTTP %ld.",
    u8"Signal K antwoordde met HTTP %ld.",
    u8"Signal K returned HTTP %ld.",
    u8"Signal K a répondu avec le statut HTTP %ld.",
  },
  { // CheckToken
    u8" Auth Token und Schreibrechte der gewählten OpenCPN-Verbindung prüfen.",
    u8" Controleer het Auth Token en de schrijfrechten voor de gekozen OpenCPN-verbinding.",
    u8" Check the Auth Token and write permissions for the selected OpenCPN connection.",
    u8" Vérifiez le jeton d’authentification et les droits d’écriture pour la connexion OpenCPN sélectionnée.",
  },
  { // MissingId
    u8"Signal K hat die Route angenommen, aber keine Routen-ID zurückgegeben.",
    u8"Signal K heeft de route geaccepteerd maar geen route-ID teruggegeven.",
    u8"Signal K accepted the route but returned no route ID.",
    u8"Signal K a accepté la route sans renvoyer d’identifiant.",
  },
  { // NetworkError
    u8"Netzwerkfehler (libcurl %d).",
    u8"Netwerkfout (libcurl %d).",
    u8"Network error (libcurl %d).",
    u8"Erreur réseau (libcurl %d).",
  },
  { // TransferError
    u8"Bei der Übertragung ist ein interner Fehler aufgetreten.",
    u8"Er is een interne fout opgetreden tijdens de overdracht.",
    u8"An internal error occurred during the transfer.",
    u8"Une erreur interne est survenue pendant le transfert.",
  },
};

static_assert(sizeof(kTranslations) / sizeof(kTranslations[0]) ==
              static_cast<std::size_t>(Text::Count));

wxString Tr(Language language, Text text) {
  return wxString::FromUTF8(kTranslations[static_cast<std::size_t>(text)]
                                         [static_cast<std::size_t>(language)]);
}

}  // namespace

