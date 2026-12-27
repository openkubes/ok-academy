# OpenKubes Academy – Operator Curriculum (de)

Curriculum 0.4.0 · Stand 2026-12-26 · bundle format 1 · Inhalte CC BY 4.0

> Maschinenlesbare Quelle: academy.de.json. Diese Datei ist eine Lesefassung für KI-Tutoren und Menschen. Befehle nur aus dem Abschnitt „Aktionen“ verwenden; für die ok-CLI gibt es noch keine Befehlszuordnungen.

## Reifegrade

- **Qualifiziert** – Für ein bestimmtes Release unabhängig abgenommen. Nur darauf werden praktische Labs gebunden.
- **Implementiert** – Code ist vorhanden und getestet, aber noch nicht unabhängig für ein Release qualifiziert.
- **Experimentell** – Proof of Concept oder technische Vorschau. Verhalten und Bedienung können sich noch ändern.
- **Geplant** – Richtung entschieden oder vorgesehen, aber noch nicht gebaut. Der Trainer beschreibt hier nur das Ziel, keine Bedienung.

Praktische Labs werden nur an OpenKubes-Releases gebunden, die dieser Trainer als qualifiziert führt. OK CLI v1.2.0 ist veröffentlicht, und der CLI-Quickstart (Kapitel 2–9) folgt ihm auf Ihren eigenen Hosts. Noch führt der Trainer kein Release als qualifiziert; deshalb gibt es keine gehosteten Live-Labs.

## Kapitel 0: Orientierung

**Lernziele:**

- Erklären, was OpenKubes verspricht und für wen es gedacht ist
- Die Infrastrukturmodelle BYOH und Talos/KubeVirt Same-Plane unterscheiden
- Die Rollen Operator und Administrator abgrenzen
- Die vier Reifegrade lesen und auf Funktionen anwenden

### 0.1 Was ist OpenKubes?

OpenKubes ist eine Plattform, mit der Teams eigene Kubernetes-Cluster auf Infrastruktur ihrer Wahl aufbauen und betreiben. Ziel ist **souveränes Kubernetes**: Die Cluster laufen auf Hosts, die das Team selbst kontrolliert, und jeder Schritt im Lebenszyklus ist nachvollziehbar und abgesichert.

Die Produktvision fasst das in einem Satz zusammen: **Any Infrastructure. One Command. Sovereign Kubernetes. Protected by Design.**

- **Any Infrastructure:** Bare Metal, Cloud-VMs oder eigene Rechenzentren, nicht nur ein bestimmter Anbieter.
- **One Command:** Eine einzige CLI (`ok`) soll mehrere Infrastrukturmodelle bedienen.
- **Sovereign Kubernetes:** Das Team behält Kontrolle über Hosts, Zugänge und Daten.
- **Protected by Design:** Sicherheit ist eingebaut, nicht nachträglich aufgesetzt.

> **Reife: Experimentell:** „One Command“ ist die Zielrichtung. Für BYOH wird der Lebenszyklus heute noch über Make bedient; die Bedienung über die `ok`-CLI wird integriert und qualifiziert (experimentell).

*Quellen: po-2026-12-11*

### 0.2 Zwei Infrastrukturmodelle

OpenKubes kennt derzeit zwei Wege, Cluster bereitzustellen. Beide sollen künftig über dieselbe CLI laufen, unterscheiden sich aber grundlegend darin, woher die Hosts kommen.

#### Talos/KubeVirt Same-Plane

Cluster entstehen als virtuelle Maschinen (KubeVirt) mit dem Betriebssystem Talos auf einer vorhandenen Plattform. Bedienung: `ok up` bzw. `ok up -f cluster.yaml`. Der Management-Cluster wird immer ausdrücklich ausgewählt, nie aus dem gerade aktiven Kube-Kontext übernommen.

> **Reife: Experimentell:** Die CLI v1.0.1 ist eine interne technische Vorschau für macOS ARM64 und Linux AMD64. Sie wird offizielles Release, sobald alle Abnahme-Gates bestanden sind.

#### Bring Your Own Host (BYOH)

Das Team bringt vorhandene Ubuntu-Hosts mit. Ein Management-Cluster nimmt diese Hosts auf und baut daraus Workload-Cluster. OpenKubes legt die Hosts selbst nicht an – das ist ein eigener Schritt außerhalb von OpenKubes.

> **Reife: Implementiert:** BYOH ist in OKLab implementiert, das als Engine dient. Seit OK CLI v1.2.0 bedienen Sie es mit `ok init` → `ok up`. Die Release Notes melden eine Live-Qualifizierung für einen Workload mit drei Control Planes und einem Worker; dieser Trainer führt das Release noch nicht als qualifiziert. Die Kapitel 2–9 zeigen den CLI-Weg Schritt für Schritt.

Dieser Trainer konzentriert sich auf **BYOH**. Talos/KubeVirt folgt später als eigenes Infrastrukturprofil.

*Quellen: po-2026-11-release, po-2026-12-11, ok241-ux-contract*

### 0.3 Operator und Administrator

OpenKubes trennt bewusst zwei Rollen. Die Trennung ist kein Formalismus, sondern eine Sicherheitsgrenze: Wer Cluster betreibt, entscheidet nicht allein darüber, welche Hosts und Änderungen erlaubt sind.

- **Operator:** legt Workspaces an, bringt den Management-Cluster hoch, nimmt Hosts auf, provisioniert und schützt Workload-Cluster, liest Status und baut zurück.
- **Administrator:** legt einmalig die Reservierungsautorität an (`commission`) und versiegelt für jeden Workload, welche Hosts und welche Absicht autorisiert sind (`authorize`).

Administrator-Schritte verlangen eine eigene, ausdrückliche Bestätigung. Technisch durchgesetzt ist das Ergebnis: commission und authorize erzeugen versiegelte Nachweise, deren Digests die Workload-Schritte prüfen.

Der Abbau des Managements erfolgt aus dem Management-Workspace durch alle, die Zugang zu ihm und zum Management-Host haben (Rolle „Operator (Management)“). Das vom täglichen Betrieb zu trennen ist eine organisatorische Regel, keine technische Prüfung.

In Kapitel 1 sehen Sie, an welchen Stellen genau diese Rollen ineinandergreifen.

*Quellen: ok241-plan*

### 0.4 Reifegrade: Was gibt es wirklich?

OpenKubes entwickelt sich schnell. Damit niemand eine Funktion bedient, die es so noch nicht gibt, kennzeichnet dieser Trainer jede Fähigkeit mit einem von vier Reifegraden:

- **Qualifiziert** – für ein bestimmtes Release unabhängig abgenommen.
- **Implementiert** – Code vorhanden und getestet, aber noch nicht unabhängig qualifiziert.
- **Experimentell** – Proof of Concept oder technische Vorschau.
- **Geplant** – Richtung entschieden, aber noch nicht gebaut.

Der Trainer folgt der tatsächlichen Produktreife und greift ihr nicht vor. Für geplante Funktionen erfinden wir keine Befehle. Praktische Labs werden nur an **qualifizierte** Releases gebunden – deshalb enthält v0.1 noch keine Live-Labs.

Die Übersicht aller Fähigkeiten mit ihrem aktuellen Reifegrad finden Sie im Bereich **Reife**.

*Quellen: po-academy-2026-12-12*

### 0.5 Grundprinzipien

Einige Prinzipien ziehen sich durch den gesamten Lebenszyklus. Wer sie verstanden hat, kann viele Situationen richtig einschätzen, auch ohne jeden Befehl zu kennen.

- **Simple outside. Secure inside.** Die Bedienung bleibt einfach; interne Details wie Gateway- oder Direktverbindung sind keine Begriffe, mit denen der Operator arbeiten muss.
- **Fail closed.** Scheitert eine Preflight-Prüfung, hält OpenKubes an, bevor es etwas ändert – mit einer STOP-Meldung. Wird eine Operation unterbrochen oder scheitert eine Prüfung mittendrin, können frühere Schritte den Zustand bereits verändert haben: OpenKubes behält den Checkpoint, macht keinen weiteren Schritt und setzt nur über diese erfasste Phase fort oder gleicht ab (zum Beispiel mit `make recover` oder durch erneutes Ausführen desselben Befehls). Ein universelles Rollback gibt es nicht.
- **Nichts wird übernommen.** Mehrdeutige oder fremde Ressourcen werden nie automatisch adoptiert.
- **Ausdrückliche Freigabe.** Sensible Änderungen brauchen eine Bestätigung, die an genau die geprüften Eingaben gebunden ist.
- **Clean State.** Eine vollständige, nachweisbare Stilllegung gehört zum Lebenszyklus.
- **Every line of code must justify its existence.** Weniger Mechanismen, dafür verlässliche.

> **Merksatz:** Eine STOP-Meldung, die eine unsichere Änderung verhindert, ist ein **korrektes Ergebnis** – kein Fehler, den man umgehen muss.

*Quellen: ok241-plan, ok241-wp2, ga-blocker-b1, po-2026-12-10*

## Kapitel 1: Architektur & Begriffe

**Lernziele:**

- Operator-Arbeitsplatz, Management-Cluster, Workload-Cluster und Hosts benennen und abgrenzen
- Management- und Workload-Workspace und ihre Isolation erklären
- Die Aufgaben von cluster.yaml, inventory.yaml und day0.yaml unterscheiden
- Vertrauensanker erklären: Host-Key-Pinning, Reservierungsautorität, Administrator-Bindung, Guard
- Lieferkette und Herkunft (Artifact Supply Chain, Git Provenance) einordnen
- Infrastructure Decoupling und den BYOH-Ablauf im Überblick beschreiben

### 1.1 Die Bausteine

```text
Operator-Arbeitsplatz (Make (heute), ok-CLI (in Qualifizierung), Workspaces)
  ── SSH, gepinnt ──► Management-Host: Management-Cluster (kind) = Cluster API, BYOH-Provider, Guard, API-Audit
                    └─► Audit-Collector (außerhalb des Management-Hosts)
  ── Lebenszyklus ──► Workload-Cluster: Host 1: Control Plane, Host 2: Worker (Ubuntu · AMD64, BYOH-Agent)
```
*Minimal-Topologie 1+1. Arbeitsplatz-, Management- und Host-Architektur sind getrennte Fragen; AMD64 ist die unterstützte BYOH-Host-Architektur, die Release-Qualifizierung steht noch aus.*

- **Operator-Arbeitsplatz:** der Rechner, auf dem der Operator arbeitet. Von hier laufen Make bzw. künftig die `ok`-CLI.
- **Management-Host:** ein eigener Host, auf dem der Management-Cluster läuft.
- **Management-Cluster:** steuert den Lebenszyklus der Workload-Cluster.
- **Workload-Hosts:** die mitgebrachten Ubuntu-Hosts, aus denen Control Plane und Worker eines Workload-Clusters werden.
- **Workload-Cluster:** der Kubernetes-Cluster, auf dem später die Anwendungen laufen.

Wichtig: Diese Bausteine können unterschiedliche Prozessorarchitekturen haben. Die CLI läuft z. B. auf einem Mac mit ARM64, während AMD64 die unterstützte BYOH-Host-Architektur ist – die Release-Qualifizierung des vollständigen Lebenszyklus steht noch aus, und ARM64 ist nicht qualifiziert. Arbeitsplatz-, Management- und Host-Architektur sind drei getrennte Fragen.

*Quellen: ok241-plan, scaleway-ops-gap*

### 1.2 Der Management-Cluster

Im BYOH-Modell ist der Management-Cluster **von sich aus** für den Lebenszyklus der Workload-Cluster verantwortlich. Er wird eigenständig auf einem dedizierten Management-Host aufgebaut, unabhängig von irgendeinem Workload.

Beim Bootstrap des Management-Clusters passiert unter anderem:

- Der Host-Schlüssel des Management-Hosts wird aus der Konfiguration gepinnt.
- Der Host wird vorbereitet (Container-Laufzeit, Systemeinstellungen).
- Benötigte Artefakte werden beschafft und verifiziert.
- Ein kind-Cluster mit Cluster API und dem BYOH-Provider entsteht.
- Guard wird mit leerem Register installiert.
- API-Audit und ein Collector außerhalb des Hosts werden eingerichtet.

> **Reife: Implementiert:** Abbau und Neuaufbau des eigenständigen Management-Clusters sind implementiert: `make destroy` im Management-Workspace (erst wenn alle Workloads abgebaut sind), danach baut `make bootstrap` einen neuen Management-Cluster mit neuer Identität auf. Noch nicht qualifiziert.

*Quellen: ok241-plan, ok241-wp3, po-2026-12-11*

### 1.3 Workspaces und Workspace Isolation

Alle Arbeit findet in **Workspaces** statt: privaten Verzeichnissen, die ausdrücklich angelegt werden. Es gibt zwei Arten:

- **Management-Workspace:** gehört zum Management-Cluster. Hier laufen auch die Administrator-Schritte.
- **Workload-Workspace:** gehört zu genau einem Workload-Cluster und ist an einen Management-Workspace gebunden.

Ein Workload-Workspace übernimmt seine Verbindungsdaten nicht aus der Umgebung, sondern leitet sie aus dem abgeschlossenen Nachweis (Receipt) des Management-Bootstraps ab. Stimmen diese Pins später nicht mehr mit dem echten Management-Cluster überein, hält OpenKubes an.

#### Was Isolation konkret heißt

- Eingaben kommen **nur aus den eigenen Dateien** des Workspace, nicht aus Umgebungsvariablen oder Kommandozeilen-Einstellungen.
- Workspace-Dateien sind nur für den Eigentümer lesbar.
- Werkzeuge wie kubectl und kustomize liegen versioniert und geprüft im Workspace; ein beliebiges kubectl aus dem PATH wird nicht verwendet.
- Ein Workspace kann nicht unbemerkt die Dateien eines anderen benutzen.

> **Reife: Implementiert:** Mit OK CLI v1.2.0 legt `ok init` die Workspaces für Sie an und führt sie je Installationskontext (Lektion 3.1). Die darunterliegende OKLab-Schnittstelle ist `make init WORKSPACE=…` bzw. mit `MANAGEMENT=…` für einen Workload.

*Quellen: ok241-wp1, ok241-wp4, ok241-wp5*

### 1.4 Das Konfigurationsmodell

Drei Dateien tragen die Konfiguration. Jede hat genau eine Aufgabe, und keine Information wird an zwei Stellen gepflegt.

- **cluster.yaml** – die einzige Quelle der gewünschten Topologie: wie der Cluster aussehen soll.
- **inventory.yaml** – das maßgebliche Host-Inventar: welche Hosts es gibt und wie man ihnen vertraut.
- **day0.yaml** – Betriebseinstellungen des Workspace, z. B. Verweise auf Reservierung und Administrator-Bindung oder die Zielversion für ein Workload Upgrade.

Es gibt keine zweite Topologie-Definition in day0.yaml. Ändert sich die Topologie, etwa bei einem Scale-out, wird der Unterschied gegen die zuletzt autorisierte, versiegelte Basis berechnet.

*Quellen: po-2026-12-10*

### 1.5 Vertrauen und Autorisierung

OpenKubes vertraut nichts nur deshalb, weil es erreichbar ist. Vier Mechanismen bilden die Vertrauensanker:

- **Host-Key-Pinning:** SSH-Schlüssel der Hosts kommen aus der Konfiguration. Es gibt kein „beim ersten Kontakt vertrauen“, und ~/.ssh wird nicht herangezogen.
- **Reservierungsautorität:** ein unveränderlicher Katalog der verfügbaren Hosts und Endpunkte. Der Administrator legt ihn einmalig an (`commission`), geprüft gegen einen unabhängig verifizierten Digest.
- **Administrator-Bindung:** pro Workload versiegelt der Administrator, welches Inventar und welche Absicht autorisiert sind (`authorize`). Der Digest der Bindung steht in der day0.yaml des Workloads.
- **Bestätigung an Eingaben gebunden:** Eine Freigabe gilt genau für die geprüften Eingaben. Ändern sie sich, gilt die Freigabe nicht mehr.

Zusammen sorgen sie dafür, dass ein Cluster nur auf Hosts entsteht, die bekannt, reserviert und autorisiert sind.

*Quellen: ok241-plan, ok241-wp3*

### 1.6 Guard: Schutz vor unbemerktem Ersetzen

Guard läuft im Management-Cluster und schützt registrierte Workload-Cluster. Der Lehrplan nennt diesen Schutz **No-Replacement Guard**: Geschützte Objekte sollen nicht unbemerkt ersetzt, gelöscht oder von anderen übernommen werden.

- `register-guard` registriert die Cluster-UID unter der Administrator-Bindung.
- `protect` setzt eine an die UID gebundene Schutzmarkierung und prüft, dass Guard eine unerlaubte Änderung tatsächlich verweigert.
- Beim Bootstrap merkt sich OpenKubes die UIDs der Guard-Objekte direkt aus der Antwort beim Anlegen. Taucht später ein Objekt mit anderer UID auf, wird es nicht übernommen – der Ablauf hält an.

Der Schutz wirkt über die UID, nicht über den Namen. Ein neues Objekt mit gleichem Namen ist für OpenKubes ein **anderes** Objekt.

> **Reife: Implementiert:** Details zu Registrierung und Schutz folgen in Kapitel 5.

*Quellen: ok241-plan, ok241-wp2*

### 1.7 Lieferkette und Herkunft

Ein sicherer Cluster nützt wenig, wenn die eingesetzten Werkzeuge und Komponenten manipuliert sein könnten. Zwei Begriffe gehören dazu:

#### Artifact Supply Chain

- Werkzeuge werden gegen veröffentlichte Prüfsummen geprüft, bevor sie verwendet werden.
- Die Python-Umgebung des Workspace wird nur aus einer Lock-Datei mit Hashes gebaut.
- Komponenten kommen aus einem Release-Lock und werden mit Bundle-Verifizierern geprüft. Ein Entwicklungs-Quell-Cache ist nur für die Entwicklung gedacht und wird im Status sichtbar markiert.

> **Reife: Implementiert:** Universal Installer: OK CLI v1.2.0 enthält einen Vertrauensanker mit einem Release-Signaturschlüssel. `ok init` wählt genau die signierte Runtime, die mit der CLI ausgeliefert wird, prüft sie per Digest und verwendet sie wieder oder lädt sie. Dieser Trainer führt das Release noch nicht als qualifiziert.

#### Git Provenance

- Gearbeitet wird aus einem geprüften, getaggten Stand – nicht aus einem beliebigen Arbeitsstand.
- Die Git-Historie ist signiert; Merges und Pushes erfolgen nur nach Freigabe.

*Quellen: ok241-wp4, po-2026-12-11*

### 1.8 Infrastructure Decoupling

OpenKubes trennt die Infrastruktur von Kubernetes. Im Scaleway-Lab ist das sichtbar an zwei getrennten Repositories: eines baut die Infrastruktur, das andere (OKLab) betreibt Kubernetes per Make und YAML.

- BYOH setzt voraus, dass Hosts bereits existieren. Wer sie anlegt, ist nicht Aufgabe des Kubernetes-Lebenszyklus.
- Die Host-Vorbereitung soll anbieterneutral sein, damit dieselben Schritte bei Scaleway, Hetzner oder im eigenen Rechenzentrum funktionieren.
- Die Stilllegung in OpenKubes betrifft nur Kubernetes. Workload- und Management-Abbau entfernen Cluster, Enrollments, Reservierungen und die Management-Laufzeit, nie die Hosts oder die Infrastruktur.
- **Host-Wiederverwendung:** Ein Reset (nativer Reset, gründliche Bereinigung, Prüfung auf saubere Hosts) hinterlässt die Hosts bereinigt und verifiziert, sodass sie einen neuen Workload aufnehmen können. Ein Reset gibt ihre Reservierungen nicht frei: Erfasste Reservierungen gibt erst der Workload-Abbau frei, nachdem Cluster und Enrollments entfernt sind.
- **Stilllegung eines Enrollments:** beendet das BYOH-Enrollment eines Hosts. Sie gehört zum Workload-Abbau und verhindert nicht grundsätzlich, denselben Host später über eine neue Reservierung und ein neues Enrollment wieder aufzunehmen.
- Ob die darunterliegende Infrastruktur entfernt wird, entscheidet und verantwortet ihr Betreiber getrennt. Eine vollständige Clean-State-Abnahme umfasst dann beide Ebenen, mit Nachweis.

> **Reife: Implementiert:** Anbieterneutrale Host-Vorbereitung ist in OKLab implementiert (IG-13); die Live-Qualifizierung steht noch aus.

*Quellen: po-2026-12-10, po-2026-12-11*

### 1.9 Der BYOH-Lebenszyklus im Überblick

```text
Management     init → bootstrap → status → destroy
Administrator  commission → authorize
Workload       init → bootstrap → reserve → enroll → provision → register-guard → protect → lifecycle-status
Day-2          scale-out → upgrade → reset → destroy
```

Der Ablauf hat drei Teile: den Management-Teil, die Administrator-Schritte und den Workload-Teil. Danach folgen Betrieb und Day-2.

- **Management:** Workspace anlegen → Management-Cluster aufbauen.
- **Administrator:** Reservierungsautorität anlegen → Workload autorisieren.
- **Workload:** Workspace anlegen → Workload-Bereich vorbereiten → reservieren → Hosts aufnehmen → provisionieren → bei Guard registrieren → schützen → Status prüfen.
- **Stilllegung:** jeden Workload in seinem Workload-Workspace abbauen; erst danach, falls nötig, das Management im Management-Workspace. `make destroy` bedeutet in den beiden Workspaces jeweils etwas anderes.

Jeder Schritt hat Voraussetzungen, ein erwartetes Ergebnis und Sicherheitsinvarianten. Diese stehen im Bereich **Aktionen**. Die konkreten Befehle für Make und für die `ok`-CLI stehen dort ebenfalls.

> **Reife: Experimentell:** Day-2-Funktionen sind teilweise noch blockiert: Ein Workload nach Scale-out stoppt bewusst (GA-Blocker S-1), Workload Upgrade stoppt bei Workloads, deren Host-Werkzeuge keine direkte API-Prüfung haben (GA-Blocker B-1; das geschützte `ok upgrade` aus v1.2.0 deckt die übrigen ab), Scale-in kommt nach GA.

*Quellen: ok241-plan, ga-blocker-s1, ga-blocker-b1*

## Kapitel 2: Installation & Vertrauenskette (Platzhalter)

**Lernziele:**

- CLI installieren und Version prüfen
- Erklären, wie der Installer bezogen und verifiziert wird
- Voraussetzungen am Arbeitsplatz prüfen

### 2.1 Quickstart 1: OK CLI installieren

Dieser Quickstart führt Sie von einer leeren Workstation zu einem laufenden, geprüften Kubernetes-Cluster auf Ihren eigenen Hosts und zurück zu einem sauberen Zustand. Sie verwenden durchgehend ein Werkzeug: die `ok`-CLI v1.2.0. Gehen Sie in dieser Reihenfolge vor: 2.1 → 4.1 → 3.1 → 5.1 → 6.1, danach 8.1, 7.1 und 9.1, wenn Sie sie brauchen.

Sie brauchen macOS ARM64 oder Linux AMD64/ARM64 mit OpenSSH und `jq` im `PATH`.

#### Selbst machen: mit Homebrew installieren

- `brew tap openkubes/tap`
- `brew trust openkubes/tap` (nur ab Homebrew 7)
- `brew install openkubes/tap/ok`
- `ok version`

`ok version` muss v1.2.0 melden. Liegt ein älteres `ok` weiter vorn im `PATH`, prüfen Sie die Homebrew-Kopie mit `"$(brew --prefix)/bin/ok" version`. Später aktualisieren Sie mit `brew upgrade openkubes/tap/ok`. Ein CLI-Upgrade behält die Runtime, an die bestehende Installationen gebunden sind.

> **Merksatz:** Die Formel installiert das offizielle v1.2.0-Bundle, fixiert per SHA-256; die vier fixierten Werte stimmen mit den Release Notes überein. Die offizielle Installationsanleitung bietet zusätzlich einen strengeren Weg: Bundle laden, SHA-256 gegen einen unabhängig beschafften Wert prüfen, die Build-Attestierung mit `gh attestation verify` prüfen, dann `sh ./install-ok.sh --archive "$ARCHIVE" --sha256 "$SHA256" --link` ausführen.

> **Reife: Implementiert:** OK CLI v1.2.0 ist ein veröffentlichtes Release. Die signierte BYOH-Runtime gibt es für macOS ARM64, Linux AMD64 und Linux ARM64.

*Quellen: ok-cli-v1.2.0, ok-homebrew-tap-ok-1.2.0*

## Kapitel 3: Workspace & Konfiguration (Platzhalter)

**Lernziele:**

- Management- und Workload-Workspace anlegen
- cluster.yaml, inventory.yaml und day0.yaml korrekt schreiben
- Typische Konfigurationsfehler an STOP-Meldungen erkennen

### 3.1 Quickstart 3: Mit ok init konfigurieren

`ok init` ist ein Assistent. Er fragt nach Ihren Hosts und dem Audit-Collector, speichert die Antworten in einem Installationskontext und prüft die signierte Runtime, die zu Ihrer CLI gehört.

#### Selbst machen

- `ok init` (auf einem Linux-Operator-Host, der das Audit-Archiv selbst hält: `ok init --audit-local`)
- `ok context`
- `ok context paths`

Geben Sie die Hosts und Fingerprints aus Lektion 4.1 ein. Wird `ok init` unterbrochen, starten Sie es erneut: Es zeigt die gespeicherten Antworten oder setzt mit der bestätigten Konfiguration fort. `ok context` listet Ihre Kontexte; `ok context paths` zeigt, wo gespeicherte Eingaben, Runtime, Logs und Nachweise liegen.

#### Wiederholbare Einrichtung

- `ok init --context edge --inventory hosts.yaml` liest die Hosts aus einem nativen OKLab-Inventar.
- `ok init --file installation.json` liest die Antworten des Assistenten aus einer privaten JSON-Datei.

> **Merksatz:** Eine gespeicherte Installation behält immer ihre ursprüngliche Runtime-Bindung. Ein CLI-Upgrade ändert sie nicht.

*Quellen: ok-cli-v1.2.0*

## Kapitel 4: Hosts vorbereiten (BYOH) (Platzhalter)

**Lernziele:**

- Host-Anforderungen kennen
- Host-Schlüssel pinnen
- Hosts anbieterneutral vorbereiten

### 4.1 Quickstart 2: Hosts vorbereiten

OpenKubes erzeugt keine Maschinen. Sie bringen sie mit und weisen OpenKubes nach, um welche Maschinen es sich handelt.

#### Was Sie brauchen

- Eine Ubuntu-24.04-VM (AMD64) für das Management.
- Eine Ubuntu-VM für die Control Plane und eine für den Worker. AMD64 ist die unterstützte Host-Architektur.
- Nicht-interaktives Root-SSH von Ihrer Workstation zu allen drei sowie Zugriff auf ihre privaten Kubernetes-API-Adressen.
- Einen Linux-Host für das Audit-Archiv, außerhalb der Management- und Workload-VMs. Entweder ein separater Linux-Operator-Host mit systemd und Root-SSH auf localhost (dann `ok init --audit-local`) oder ein bestehender Linux-Collector.

#### Selbst machen: jeden Host-Schlüssel pinnen

Notieren Sie für jeden Host und für den Audit-Collector Hostname, Adresse und ED25519-SHA-256-Fingerprint. Beschaffen Sie den Fingerprint unabhängig: über die VM-Konsole, die Provisioning-Konsole oder ein freigegebenes Inventar. Auf der Konsole des Hosts gibt `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` ihn aus.

> **Merksatz:** Übernehmen Sie den Fingerprint nicht aus Ihrer ersten SSH-Verbindung. Damit würden Sie dem vertrauen, was gerade geantwortet hat – genau das soll das Pinnen ausschließen.

Verwenden Sie eine frühere Management-VM erneut, prüfen Sie zuerst, dass ihre alten Container und Volumes entfernt sind.

*Quellen: ok-cli-v1.2.0*

## Kapitel 5: Cluster erstellen (Platzhalter)

**Lernziele:**

- Management-Cluster aufbauen
- Reservieren, aufnehmen, provisionieren
- Bei Guard registrieren und schützen
- Freigabepunkte erkennen und richtig bestätigen

### 5.1 Quickstart 4: Mit ok up bereitstellen

`ok up` installiert den Management-Cluster und Ihren ersten Workload. Bei einer neuen Installation zeigt es einen Plan für beide Rollen: Management-Administrator und Workload-Operator.

#### Selbst machen

- `ok up`

Lesen Sie den Plan, bevor Sie zustimmen. Prüfen Sie die gepinnten Hosts, das Audit-Ziel und die Operationen. Tippen Sie dann `ok`. Ein Neustart, eine Recovery oder ein geänderter Umfang bekommt eine eigene Freigabe.

Hinter dem Plan baut die Engine das Management auf, reserviert und nimmt die Hosts auf, provisioniert den Workload, registriert ihn beim No-Replacement Guard und schützt ihn.

> **Merksatz:** Mit `--verbose` sehen Sie mehr Details, mit `--json` maschinenlesbare Ereignisse. Nachweise landen unter `$XDG_STATE_HOME/ok/runs`, das vollständige technische Log unter `$XDG_STATE_HOME/ok/logs`.

> **Reife: Implementiert:** Die Release Notes melden eine Live-Qualifizierung für einen Workload mit drei Control Planes und einem Worker. Der Workload mit zwei Hosts in diesem Quickstart folgt dem offiziellen Quickstart, ist in dieser Qualifizierung aber nicht genannt.

*Quellen: ok-cli-v1.2.0*

## Kapitel 6: Betrieb & Nachweise (Platzhalter)

**Lernziele:**

- Status lesen und einen gesunden Zustand erkennen
- Audit und Nachweise auswerten
- Mehrere Workloads an einem Management-Cluster überblicken

### 6.1 Quickstart 5: Nachweisen, dass der Cluster funktioniert

Ein abgeschlossenes `ok up` ist nicht das Ende. Weisen Sie das Ergebnis selbst nach.

#### Selbst machen

- `ok up` (erneut: eine fertige Installation wird geprüft, nichts ändert sich)
- `ok status`
- `ok kubeconfig --cluster <name> --output <name>.kubeconfig`
- `kubectl --kubeconfig <name>.kubeconfig get nodes`

Verwenden Sie den Workload-Namen aus `ok init`. `ok kubeconfig` prüft den Zugang und schreibt eine neue private Datei. `ok kubeconfig --cluster management --output management.kubeconfig` macht dasselbe für das Management.

> **Merksatz:** Ihr Cluster ist bereit, wenn das wiederholte `ok up` keine Freigabe verlangt, `ok status` kein Problem meldet und `kubectl` die Control-Plane- und Worker-Nodes auflistet.

#### Persistenten Speicher prüfen

Anwendungen mit Datenbank, etwa die OpenKubes Console, brauchen persistenten Speicher. Ein neuer BYOH-Cluster hat meist noch keine StorageClass.

- `export KUBECONFIG=$PWD/<name>.kubeconfig`
- `kubectl get storageclass`

Ist eine Klasse mit `(default)` markiert, sind Sie fertig. Gibt es keine, installieren Sie für Entwicklung und Lernen den Rancher Local Path Provisioner:

- `kubectl apply -f https://raw.githubusercontent.com/rancher/local-path-provisioner/v0.0.32/deploy/local-path-storage.yaml`
- `kubectl patch storageclass local-path -p '{"metadata":{"annotations":{"storageclass.kubernetes.io/is-default-class":"true"}}}'` (nur wenn keine andere Klasse mit `(default)` markiert ist)
- `kubectl get pods -n local-path-storage` → der Provisioner-Pod ist `Running`
- `kubectl get storageclass` → `local-path (default)`

Local Path legt jedes Volume auf der Platte eines einzelnen Nodes ab. Es wird nicht repliziert: Fällt dieser Node aus, sind seine Daten verloren. Verwenden Sie in Produktion replizierten Speicher.

> **Reife: Geplant:** Automatische Local-Path-Bereitstellung ist für OK CLI v1.2.2 geplant. Bis dahin installieren Sie ihn wie hier gezeigt selbst.

*Quellen: ok-cli-v1.2.0, local-path-provisioner-v0.0.32*

## Kapitel 7: Day-2-Betrieb (Platzhalter)

**Lernziele:**

- Scale-out sicher durchführen
- Workload Upgrade sicher durchführen
- Grenzen der aktuellen Version kennen

### 7.1 Quickstart 7: Geschütztes Kubernetes-Upgrade

`ok upgrade` führt ein geschütztes direktes In-place-Kubernetes-Upgrade eines Workloads aus. Dabei bleiben No-Replacement Guard, TLS-Identitätsprüfungen, Sicherheits-Gates je Host und eine abschließende Prüfung erhalten.

#### Selbst machen

- `ok upgrade check --cluster <name> --kubernetes-version vX.Y.Z`
- `ok upgrade run --cluster <name> --kubernetes-version vX.Y.Z`
- `ok upgrade status --cluster <name>`
- `ok upgrade verify --cluster <name>`

Beginnen Sie immer mit `check`. Prüfen Sie dann den einen gebundenen Plan von `run` und geben Sie ihn frei. Die CLI zeigt fünf nummerierte Phasen und ordnet jeden Node seiner Phase zu. Nach erfolgreicher Prüfung und Bereinigung werden die temporären Upgrade-Freigaben geschlossen. Verwenden Sie nur eine freigegebene Zielversion.

> **Reife: Implementiert:** Die Release Notes melden eine Live-Qualifizierung für einen Workload mit drei Control Planes und einem Worker. Das Upgrade stoppt, wenn der effektive Cilium-Secret-Zugriff unsicher ist oder nicht geprüft werden kann. Workloads, deren Host-Werkzeuge keine direkte API-Prüfung haben, stoppen weiterhin (GA-Blocker B-1). Ein allgemeines Rollback oder Snapshot-Restore gibt es nicht.

*Quellen: ok-cli-v1.2.0, ga-blocker-b1*

## Kapitel 8: Störungen & Wiederherstellung (Platzhalter)

**Lernziele:**

- STOP-Bedingungen lesen und richtig reagieren
- Unterbrochene Abläufe sicher fortsetzen
- Abweichungen zwischen Soll und Ist erkennen

### 8.1 Quickstart 6: Eine unterbrochene Operation fortsetzen

Netzabbrüche, zugeklappte Laptops und Ctrl-C passieren. OpenKubes zeichnet jeden Lebenszyklusschritt auf, deshalb setzen Sie fort, statt neu zu beginnen.

#### Selbst machen

- `ok status`
- `ok recover`

`ok recover` setzt die aufgezeichnete unterbrochene Operation fort. Verwenden Sie es nur nach einer Unterbrechung. Wurde `ok init` selbst unterbrochen, starten Sie stattdessen `ok init` erneut.

#### Ein STOP richtig lesen

Ein STOP ist kein Absturz. OpenKubes hat einen Zustand gefunden, den es nicht als sicher nachweisen kann, und angehalten. Lesen Sie die Meldung, beheben Sie die Ursache und führen Sie den Befehl erneut aus.

> **Merksatz:** Bewahren Sie die ursprünglichen Quittungen und Logs auf. Löschen Sie nie Workspace-Dateien, um „neu anzufangen“; damit entfernen Sie die Aufzeichnung, von der die Recovery abhängt. Ein allgemeines Rollback gibt es nicht.

*Quellen: ok-cli-v1.2.0*

## Kapitel 9: Rückbau & Clean State (Platzhalter)

**Lernziele:**

- Workload zurückbauen und abmelden
- Hosts übergeben: wiederverwenden oder die Infrastruktur von ihrem Betreiber entfernen lassen
- Den sauberen Zustand nachweisen

### 9.1 Quickstart 8: Sauber abbauen

Bauen Sie in umgekehrter Reihenfolge ab: zuerst die Workloads, zuletzt das Management. Jeder Abbau hat eine eigene Freigabe.

#### Selbst machen

- `ok down --cluster <name>`
- `ok status --cluster management`
- `ok down --cluster management`

Warten Sie vor dem nächsten Schritt auf die Erfolgsmeldung des Abbaus. Der Abbauplan zeigt die aufgezeichnete Backup-Richtlinie; lesen Sie seine Warnung vor Datenverlust, bevor Sie zustimmen.

#### Danach

- Bewahren Sie das Audit-Archiv auf, wenn Sie einen Cluster stilllegen.
- Ihre Hosts existieren weiter. Verwenden Sie sie wieder oder lassen Sie sie von ihrem Eigentümer entfernen: OpenKubes löscht nie Infrastruktur.
- Für einen Neustart mit der aktuellen CLI: `ok init --context <neuer-name>`.

> **Reife: Implementiert:** Die Release Notes melden, dass Multi-Cluster-Isolation und unabhängiger Abbau gezeigt wurden. Eine neue unbeaufsichtigte Multi-Cluster-Bereitstellung über die öffentliche CLI ist nicht qualifiziert; deshalb bleibt dieser Quickstart bei einem Workload.

*Quellen: ok-cli-v1.2.0*

## Kapitel 10: OpenKubes Console (Platzhalter)

**Lernziele:**

- Prüfen, ob ein Kubernetes-Cluster für die Console bereit ist
- Die Console mit Helm installieren und im Browser öffnen
- Den ersten Super Admin mit TOTP anlegen
- Den Local Cluster und seine Live-Ressourcen sehen und die Installation prüfen

### 10.1 Console 1: Einen Kubernetes-Cluster vorbereiten

Die OpenKubes Console läuft in einem Kubernetes-Cluster und beobachtet genau diesen Cluster. Dieser Pfad steht für sich: Sie brauchen keine BYOH-Installation. Probieren Sie ihn mit einem lokalen Kind-Cluster aus oder verwenden Sie einen bestehenden Cluster, etwa den aus dem BYOH-Quickstart.

Wenig Zeit? Der Quick Install auf der Startseite führt alle Schritte dieses Pfads mit einem Befehl aus (`make quick-install`). Dieser Pfad erklärt jeden Schritt.

Sie brauchen Docker (für Kind), `kubectl` und Helm v3.8 oder neuer. Mit Homebrew: `brew install kind kubectl helm`.

#### Selbst machen: Kind auf Ihrem Rechner

- `kind create cluster --name ok-console`
- `kubectl config current-context` → `kind-ok-console`

#### Oder: ein bestehender Cluster

Richten Sie `kubectl` auf seine kubeconfig aus. Für einen BYOH-Cluster: `ok kubeconfig --cluster <name> --output <name>.kubeconfig` (Lektion 6.1), dann `export KUBECONFIG=$PWD/<name>.kubeconfig`. Die Console braucht Kubernetes 1.27 oder neuer.

#### Prüfen

- `kubectl get nodes` → alle Nodes `Ready`
- `kubectl auth can-i create namespace` → `yes`
- `helm version` → v3.8 oder neuer

*Quellen: ok-console-v0.1.1*

### 10.2 Console 2: Persistenten Speicher prüfen

Die Console bringt ihre eigene PostgreSQL-Datenbank mit. Sie speichert ihre Daten auf einem persistenten Volume mit 5 GiB aus der Standard-StorageClass des Clusters. Fehlt diese, bleibt der Datenbank-Pod `Pending`, und die Console startet nie.

#### Selbst machen

- `kubectl get storageclass`

Ist eine Klasse mit `(default)` markiert, überspringen Sie den Rest dieser Lektion. Kind bringt eine mit (`standard`).

#### Keine Standard-StorageClass? (Entwicklung und Lernen)

Installieren Sie den Rancher Local Path Provisioner:

- `kubectl apply -f https://raw.githubusercontent.com/rancher/local-path-provisioner/v0.0.32/deploy/local-path-storage.yaml`
- `kubectl patch storageclass local-path -p '{"metadata":{"annotations":{"storageclass.kubernetes.io/is-default-class":"true"}}}'` (nur wenn keine andere Klasse mit `(default)` markiert ist)
- `kubectl get pods -n local-path-storage` → der Provisioner-Pod ist `Running`
- `kubectl get storageclass` → `local-path (default)`

> **Merksatz:** Local Path legt jedes Volume auf der Platte eines einzelnen Nodes ab. Es wird nicht repliziert: Fällt dieser Node aus, sind seine Daten verloren. Verwenden Sie in Produktion replizierten Speicher.

*Quellen: ok-console-v0.1.1, local-path-provisioner-v0.0.32*

### 10.3 Console 3: Mit Helm installieren

Ein Standard-Helm-Befehl installiert die Console. Werte sind nicht nötig: Das Chart holt das passende Console-Image, betreibt PostgreSQL, erzeugt alle Passwörter, Schlüssel und Zertifikate im Cluster und beobachtet diesen Cluster.

#### Selbst machen

- `helm install ok-console oci://ghcr.io/openkubes/charts/ok-console --version 0.1.1 --namespace openkubes --create-namespace --wait --timeout 10m`
- `kubectl -n openkubes get pods,pvc`

`helm install` kehrt zurück, sobald die Console bereit ist, und zeigt die nächsten Schritte an. Jeder Pod sollte `Running` sein und der PVC `Bound`.

> **Merksatz:** Wartet `helm install` und bleibt der Datenbank-Pod `Pending`, hat der Cluster keine funktionierende Standard-StorageClass. Gehen Sie zurück zu Lektion 10.2.

> **Reife: Implementiert:** OpenKubes Console 0.1.1 (Chart `ok-console` 0.1.1).

*Quellen: ok-console-v0.1.1*

### 10.4 Console 4: Die Console im Browser öffnen

Für einen ersten Blick brauchen Sie weder Ingress noch DNS. `kubectl port-forward` verbindet einen Port auf Ihrem Rechner mit der Console.

#### Selbst machen

- `kubectl -n openkubes port-forward svc/ok-console-console 8443:8787`

Lassen Sie den Befehl laufen und öffnen Sie `https://localhost:8443`. Ihr Browser warnt einmal vor dem Zertifikat: Das Chart hat es im Cluster erzeugt. Akzeptieren Sie es, um fortzufahren. Beenden Sie die Weiterleitung später mit Ctrl-C.

> **Merksatz:** Port-Forwarding verwendet Ihre eigenen Kubernetes-Zugangsdaten; niemand sonst erreicht die Console auf diesem Weg. Für eine öffentliche Adresse mit vertrauenswürdigem Zertifikat unterstützt das Chart einen Ingress.

*Quellen: ok-console-v0.1.1*

### 10.5 Console 5: Den ersten Super Admin anlegen

Eine neue Console hat kein Konto und kein Standardpasswort. Sie öffnet eine Ersteinrichtungsseite. Sie übernehmen sie mit einem einmaligen Setup-Code, den nur jemand mit Zugriff auf den Cluster erzeugen kann.

#### Selbst machen

- `kubectl -n openkubes exec deploy/ok-console-console -- /nodejs/bin/node bff/cli/setupCode.mjs`

Geben Sie den Code auf der Einrichtungsseite zusammen mit Benutzername und Passwort Ihrer Wahl ein. Sie sind jetzt der Super Admin. Melden Sie sich an.

Der Code gilt einmal und läuft nach 15 Minuten ab. Wenn Sie den Befehl erneut ausführen, ersetzt er den alten Code.

#### Empfohlen: das Konto mit TOTP schützen

TOTP ist optional und für den Abschluss der Installation nicht nötig. Eine neue Installation startet mit ausgeschaltetem TOTP. Wir empfehlen, es einzuschalten: Öffnen Sie **Settings → Security**, scannen Sie den QR-Code mit einer Authenticator-App und bestätigen Sie mit dem sechsstelligen Code. Danach melden Sie sich mit Passwort plus Code an.

> **Merksatz:** Behandeln Sie den Setup-Code wie ein Passwort: Fügen Sie ihn nie in Chats oder Tickets ein.

*Quellen: ok-console-v0.1.1*

### 10.6 Console 6: Local Cluster und Live-Ressourcen sehen

Den Cluster, in dem die Console läuft, registrieren Sie nie selbst. Der mit dem Chart installierte Observer beobachtet ihn, und die Console zeigt ihn als Ihren Local Cluster: unter **Clusters** mit dem Namen `local`.

#### Selbst machen

- Nach der Anmeldung **Clusters** öffnen und `local` finden.
- Den **Resource Explorer** für diesen Cluster öffnen.
- Ihre Nodes, den Namespace `openkubes` und die Pods der Console finden.
- Mit `kubectl get nodes` und `kubectl -n openkubes get pods` vergleichen. Beide Ansichten sollten übereinstimmen.

Fehlt der Local Cluster, machen Sie mit Lektion 10.7 weiter.

*Quellen: ok-console-v0.1.1*

### 10.7 Console 7: Prüfen und Fehler beheben

Ihre Installation ist fertig, wenn jeder Pod bereit ist, Sie sich anmelden können und der Local Cluster Live-Ressourcen zeigt. Fehlt etwas, sagt Kubernetes Ihnen meist, warum.

#### Selbst machen

- `helm status ok-console -n openkubes`
- `kubectl -n openkubes get pods,pvc`
- `kubectl -n openkubes get events --sort-by=.lastTimestamp`
- `kubectl -n openkubes logs deploy/ok-console-console`

#### Typische Ursachen

- PostgreSQL-Pod `Pending`, PVC nicht `Bound`: keine Standard-StorageClass (Lektion 10.2).
- `port-forward` schlägt fehl: Der Console-Pod ist noch nicht bereit. Prüfen Sie Events und Logs.
- Setup-Code abgelehnt: Er wurde schon verwendet oder ist abgelaufen. Erzeugen Sie einen neuen (Lektion 10.5).

#### Neu beginnen

**Warnung:** Diese Befehle löschen Daten, die sich nicht wiederherstellen lassen. `helm uninstall` löscht auch das Datenbank-Volume (PVC) der Console mit allen Konten und Einstellungen. `kind delete cluster` löscht den ganzen Kind-Cluster. Führen Sie sie nur für eine Testinstallation aus, die Sie entfernen möchten.

- `helm uninstall ok-console -n openkubes`
- `kind delete cluster --name ok-console` (nur Kind)

*Quellen: ok-console-v0.1.1*

## Karteikarten

- **c01** (Kap. 0) Wie lautet die Produktvision von OpenKubes? → Any Infrastructure. One Command. Sovereign Kubernetes. Protected by Design.
- **c02** (Kap. 0) Welche zwei Infrastrukturmodelle kennt OpenKubes derzeit? → Bring Your Own Host (BYOH) und Talos/KubeVirt Same-Plane.
- **c03** (Kap. 0) Wer legt bei BYOH die Hosts an? → Nicht OpenKubes. Die Hosts existieren bereits bzw. werden in einem eigenen Infrastrukturschritt angelegt.
- **c04** (Kap. 0) Wie wird der BYOH-Lebenszyklus heute bedient? → Über die ok-CLI v1.2.0 (ok init → ok up) mit OKLab als Engine. Die Make-Schnittstelle von OKLab bleibt darunter verfügbar.
- **c05** (Kap. 0) Welche zwei Schritte sind dem Administrator vorbehalten? → commission (Reservierungsautorität anlegen) und authorize (Workload-Bindung versiegeln).
- **c06** (Kap. 0) Die vier Reifegrade im Trainer? → Qualifiziert, Implementiert, Experimentell, Geplant.
- **c07** (Kap. 0) Woran werden praktische Labs gebunden? → Nur an qualifizierte OpenKubes-Releases.
- **c08** (Kap. 0) Was bedeutet „Fail closed“? → Ein fehlgeschlagener Preflight hält an, bevor sich etwas ändert (STOP). Eine unterbrochene Operation behält ihren Checkpoint und wird nur über die erfasste Phase fortgesetzt oder abgeglichen; ein universelles Rollback gibt es nicht.
- **c09** (Kap. 0) Ist eine STOP-Meldung, die eine unsichere Änderung verhindert, ein Fehler? → Nein. Sie ist ein korrektes Ergebnis für den Operator.
- **c10** (Kap. 0) Was bedeutet „Simple outside. Secure inside.“? → Einfache Bedienung nach außen; interne Details wie Gateway- oder Direktverbindung sind keine Operator-Begriffe.
- **c11** (Kap. 0) Wie wird bei ok up der Management-Cluster gewählt? → Immer ausdrücklich, nie aus dem gerade aktiven Kube-Kontext.
- **c12** (Kap. 1) Wofür ist der Management-Cluster im BYOH-Modell verantwortlich? → Für den Lebenszyklus der Workload-Cluster.
- **c13** (Kap. 1) Worauf läuft der Management-Cluster? → Als kind-Cluster auf einem dedizierten Management-Host.
- **c14** (Kap. 1) Welche Komponenten richtet der Management-Bootstrap ein? → Cluster API mit BYOH-Provider, Guard mit leerem Register, API-Audit mit Collector außerhalb des Hosts.
- **c15** (Kap. 1) Welche zwei Workspace-Arten gibt es? → Management-Workspace und Workload-Workspace.
- **c16** (Kap. 1) Woher bezieht ein Workload-Workspace seine Management-Pins? → Aus dem abgeschlossenen Nachweis (Receipt) des Management-Bootstraps.
- **c17** (Kap. 1) Woher kommen Eingaben in einem Workspace? → Nur aus den eigenen Dateien des Workspace – nicht aus Umgebungsvariablen oder Make-Einstellungen.
- **c18** (Kap. 1) Welches kubectl verwendet ein Workspace? → Das gepinnte und geprüfte kubectl im Workspace, nicht eines aus dem PATH.
- **c19** (Kap. 1) Aufgabe von cluster.yaml? → Einzige Quelle der gewünschten Topologie.
- **c20** (Kap. 1) Aufgabe von inventory.yaml? → Maßgebliches Host-Inventar.
- **c21** (Kap. 1) Aufgabe von day0.yaml? → Betriebseinstellungen des Workspace, z. B. Reservierungs- und Administrator-Digest oder Upgrade-Zielversion. Keine zweite Topologie.
- **c22** (Kap. 1) Was heißt Host-Key-Pinning bei OpenKubes? → SSH-Schlüssel kommen aus der Konfiguration; kein Vertrauen beim ersten Kontakt, ~/.ssh wird nicht verwendet.
- **c23** (Kap. 1) Was ist die Reservierungsautorität? → Ein unveränderlicher Katalog der Hosts und Endpunkte, einmalig vom Administrator angelegt.
- **c24** (Kap. 1) Was versiegelt die Administrator-Bindung? → Inventar- und Absichts-Hashes eines Workloads.
- **c25** (Kap. 1) Woran ist eine Freigabe gebunden? → An genau die geprüften Eingaben. Ändern sie sich, gilt sie nicht mehr.
- **c26** (Kap. 1) Was macht register-guard? → Registriert die Cluster-UID unter der Administrator-Bindung im Guard-Register.
- **c27** (Kap. 1) Wann gilt ein Workload als geschützt? → Wenn die UID-gebundene Schutzmarkierung gesetzt und eine Verweigerung durch Guard nachgewiesen ist.
- **c28** (Kap. 1) Ist ein neues Objekt mit gleichem Namen für OpenKubes dasselbe Objekt? → Nein. Entscheidend ist die UID; ein Objekt mit anderer UID wird nicht übernommen.
- **c29** (Kap. 1) Was heißt Artifact Supply Chain im Trainer? → Werkzeuge und Komponenten werden gegen Prüfsummen bzw. Release-Locks verifiziert, bevor sie verwendet werden.
- **c30** (Kap. 1) Was heißt Git Provenance? → Arbeit aus einem geprüften, getaggten Stand; signierte Git-Historie; Merges nur nach Freigabe.
- **c31** (Kap. 1) Wie steht es um den Universal Installer? → Implementiert: veröffentlicht mit OK CLI v1.2.0. ok init prüft die signierte Runtime per Digest gegen den Vertrauensanker der CLI. In diesem Trainer noch nicht als qualifiziert geführt.
- **c32** (Kap. 1) Was bedeutet Infrastructure Decoupling? → Infrastruktur und Kubernetes-Lebenszyklus sind getrennt; BYOH setzt existierende Hosts voraus.
- **c33** (Kap. 1) Was gehört zu einer vollständigen Stilllegung? → Kubernetes mit Nachweis stillgelegt (Workload-Abbau, bei Bedarf danach Management-Abbau). Die Infrastruktur entfernt ihr Betreiber in einem eigenen Schritt – oder die bereinigten Hosts werden wiederverwendet.
- **c34** (Kap. 1) Reihenfolge im Workload-Teil? → init → bootstrap → reserve → enroll → provision → register-guard → protect → lifecycle-status.
- **c35** (Kap. 1) Was macht make destroy – und was nicht? → Das hängt vom Workspace ab. Workload-Workspace: Abbau und Abmeldung des Workloads; Management, Nachbarn und Infrastruktur bleiben. Management-Workspace: Abbau des Managements, nur wenn es leer ist; der Host bleibt.
- **c36** (Kap. 1) Warum sind Arbeitsplatz- und Host-Architektur getrennte Fragen? → Die CLI läuft z. B. auf ARM64-Macs, während AMD64 die unterstützte BYOH-Host-Architektur ist (Release-Qualifizierung steht noch aus).
- **c37** (Kap. 1) Was muss vor make destroy im Management-Workspace gelten? → Alle Workloads sind vorher abgebaut und das Management ist nachweislich leer: keine Cluster, Enrollments, Reservierungen oder Guard-Registrierungen. Der Host bleibt.

## Quiz

**q01** (Kap. 0) Was setzt das BYOH-Modell voraus?

- (a) OpenKubes legt die VMs beim Cloud-Anbieter an
- (b) Die Hosts existieren bereits und sind erreichbar
- (c) Talos ist auf allen Hosts installiert
- (d) Der Management-Cluster läuft auf einem Workload-Host

Antwort: (b). Bei BYOH bringt das Team vorhandene Ubuntu-Hosts mit. Das Anlegen der Hosts ist ein eigener Schritt außerhalb von OpenKubes.

**q03** (Kap. 0) Welcher Schritt gehört zum Administrator?

- (a) make provision
- (b) make authorize
- (c) make enroll
- (d) make lifecycle-status

Antwort: (b). commission und authorize sind Administrator-Schritte mit eigener Bestätigung.

**q04** (Kap. 0) Warum enthält diese Version keine Live-Labs?

- (a) Weil der Trainer nur im Browser läuft
- (b) Weil Labs nur an Releases gebunden werden, die der Trainer als qualifiziert führt, und noch keines so geführt wird
- (c) Weil Multipass auf dem Mac nicht läuft
- (d) Weil die Sandbox zu teuer ist

Antwort: (b). Der Trainer folgt der Produktreife. Praktische Labs kommen erst mit einem qualifizierten Release.

**q05** (Kap. 0) Ein Ablauf hält mit STOP an und meldet „nothing was changed“. Wie ist das einzuordnen?

- (a) Als Fehler, der sofort umgangen werden muss
- (b) Als korrektes, sicheres Ergebnis, das man lesen und verstehen sollte
- (c) Als Hinweis, die Umgebungsvariablen anzupassen
- (d) Als Zeichen, den Workspace zu löschen

Antwort: (b). Eine Ablehnung im Preflight: Die Prüfung ist vor jeder Änderung gescheitert. Fail closed schützt den Zustand; die STOP-Meldung zu lesen ist die richtige Reaktion.

**q06** (Kap. 0) Wie wird bei ok up für Talos/KubeVirt der Management-Cluster ausgewählt?

- (a) Aus dem aktiven Kube-Kontext
- (b) Automatisch der erste gefundene Cluster
- (c) Immer ausdrücklich
- (d) Über eine Umgebungsvariable

Antwort: (c). Der Management-Cluster wird nie aus dem gerade aktiven Kontext übernommen.

**q07** (Kap. 0) Welche Aussage passt zu „Simple outside. Secure inside.“?

- (a) Der Operator wählt zwischen Gateway- und Direktverbindung
- (b) Interne Verbindungsdetails sind keine Operator-Begriffe
- (c) Sicherheitsprüfungen sind optional
- (d) Die Bedienung braucht viele Parameter

Antwort: (b). Gateway oder direkte Verbindung sind Implementierungsdetails. Der Operator arbeitet mit einfachen Begriffen.

**q08** (Kap. 0) Was passiert mit mehrdeutigen oder fremden Ressourcen?

- (a) Sie werden automatisch übernommen
- (b) Sie werden automatisch gelöscht
- (c) Sie werden nie automatisch übernommen
- (d) Sie werden umbenannt

Antwort: (c). OpenKubes adoptiert mehrdeutige Ressourcen nie automatisch.

**q09** (Kap. 1) Wo läuft der Management-Cluster im BYOH-Modell?

- (a) Auf dem Operator-Arbeitsplatz
- (b) Als kind-Cluster auf einem dedizierten Management-Host
- (c) Auf dem ersten Worker
- (d) Beim Cloud-Anbieter als Managed Kubernetes

Antwort: (b). Der Management-Cluster wird eigenständig auf einem dedizierten Management-Host aufgebaut.

**q10** (Kap. 1) Woher bekommt ein Workload-Workspace seine Management-Pins?

- (a) Aus ~/.kube/config
- (b) Aus Umgebungsvariablen
- (c) Aus dem abgeschlossenen Management-Nachweis
- (d) Vom Administrator per E-Mail

Antwort: (c). Die Pins werden aus dem Receipt des Management-Bootstraps abgeleitet.

**q11** (Kap. 1) Welche Datei ist die einzige Quelle der gewünschten Topologie?

- (a) day0.yaml
- (b) inventory.yaml
- (c) cluster.yaml
- (d) authority.json

Antwort: (c). cluster.yaml beschreibt die Topologie; inventory.yaml das Host-Inventar; day0.yaml Betriebseinstellungen.

**q12** (Kap. 1) Welche Datei ist das maßgebliche Host-Inventar?

- (a) cluster.yaml
- (b) inventory.yaml
- (c) day0.yaml
- (d) tools.env

Antwort: (b). inventory.yaml ist das maßgebliche Host-Inventar.

**q13** (Kap. 1) Ein Operator setzt eine Einstellung per Umgebungsvariable statt in der Workspace-Datei. Was passiert?

- (a) Sie hat Vorrang vor der Datei
- (b) Sie wird zusätzlich übernommen
- (c) Der Ablauf hält an, bevor etwas gelesen oder geschrieben wird
- (d) Sie wird ignoriert und still verworfen

Antwort: (c). In einem Workspace kommen Eingaben nur aus Dateien. Fremde Einstellungen führen zu STOP.

**q14** (Kap. 1) Was gilt für das Host-Key-Pinning?

- (a) Beim ersten Kontakt wird dem Host vertraut
- (b) Schlüssel kommen aus ~/.ssh/known_hosts
- (c) Schlüssel kommen aus der Konfiguration; kein Vertrauen beim ersten Kontakt
- (d) Pinning ist optional

Antwort: (c). OpenKubes nutzt kein Trust on First Use und zieht ~/.ssh nicht heran.

**q15** (Kap. 1) Wie oft wird die Reservierungsautorität angelegt?

- (a) Bei jedem Workload
- (b) Einmalig
- (c) Bei jedem Scale-out
- (d) Bei jedem Upgrade

Antwort: (b). Der Katalog ist unveränderlich und wird einmalig mit commission angelegt.

**q16** (Kap. 1) Was versiegelt make authorize?

- (a) Die Kubernetes-Version
- (b) Inventar- und Absichts-Hashes eines Workloads
- (c) Die SSH-Schlüssel des Operators
- (d) Die Guard-Installation

Antwort: (b). Die Administrator-Bindung legt fest, welches Inventar und welche Absicht für den Workload autorisiert sind.

**q17** (Kap. 1) Wann ist der Schritt protect erfolgreich?

- (a) Sobald das Label gesetzt ist
- (b) Wenn eine Verweigerung durch Guard nachgewiesen ist
- (c) Wenn der Cluster erreichbar ist
- (d) Wenn der Administrator zustimmt

Antwort: (b). Schutz zählt erst, wenn Guard eine unerlaubte Änderung nachweislich verweigert.

**q18** (Kap. 1) Ein Guard-Objekt mit gleichem Namen, aber anderer UID taucht auf. Was tut OpenKubes?

- (a) Übernimmt es
- (b) Ersetzt es stillschweigend
- (c) Hält an und übernimmt es nicht
- (d) Ignoriert die UID

Antwort: (c). Fortgesetzt werden nur Objekte, deren UID aus der eigenen Anlage-Antwort stammt. Alles andere stoppt.

**q19** (Kap. 1) Welche Aussage zum Universal Installer stimmt heute?

- (a) Er ist qualifiziert und veröffentlicht
- (b) Er ist mit OK CLI v1.2.0 veröffentlicht und prüft die signierte Runtime per Digest; der Trainer führt ihn noch nicht als qualifiziert
- (c) Er ist nur geplant
- (d) Er ersetzt OKLab vollständig

Antwort: (b). Implementiert: mit v1.2.0 veröffentlicht; die Qualifizierung wird getrennt geführt.

**q20** (Kap. 1) Was gehört zu Git Provenance?

- (a) Arbeiten aus einem beliebigen Branch
- (b) Arbeiten aus einem geprüften, getaggten Stand mit signierter Historie
- (c) Automatische Merges
- (d) Force-Push nach jedem Lauf

Antwort: (b). Herkunft heißt: geprüfter Stand, signierte Historie, Freigabe vor Merge.

**q21** (Kap. 1) Was baut make destroy in einem Workload-Workspace ab?

- (a) Workload, Management und Infrastruktur
- (b) Nur den Workload, inklusive Abmeldung
- (c) Nur die Infrastruktur
- (d) Nur den Management-Cluster

Antwort: (b). destroy ist Workload-Abbau und Abmeldung. Management und Infrastruktur bleiben unberührt.

**q22** (Kap. 1) Welche Reihenfolge stimmt im Workload-Teil?

- (a) enroll → reserve → provision → protect
- (b) bootstrap → reserve → enroll → provision → register-guard → protect
- (c) provision → reserve → enroll → protect
- (d) protect → register-guard → provision

Antwort: (b). Workload-Bereich vorbereiten, reservieren, Hosts aufnehmen, provisionieren, registrieren und schützen.

**q23** (Kap. 1) Die CLI läuft auf einem Mac mit ARM64. Was folgt daraus für die Hosts?

- (a) Die Hosts müssen auch ARM64 sein
- (b) Nichts automatisch – Host-Architektur ist eine eigene Frage; AMD64 ist die unterstützte Host-Architektur
- (c) Die Hosts müssen macOS nutzen
- (d) Die Hosts brauchen keinen Agent

Antwort: (b). Arbeitsplatz-, Management- und Host-Architektur sind getrennte Fragen.

**q24** (Kap. 1) Was bedeutet Infrastructure Decoupling für die Stilllegung?

- (a) make destroy entfernt alles, auch die Hosts
- (b) OpenKubes legt Kubernetes still; die Infrastruktur zu entfernen ist ein eigener Schritt mit eigenem Verantwortlichen
- (c) OpenKubes löscht die VMs beim Cloud-Anbieter
- (d) Die Stilllegung ist optional

Antwort: (b). Workload- und Management-Abbau entfernen nie Hosts oder Infrastruktur. Bereinigte Hosts können wiederverwendet werden; über das Entfernen der Infrastruktur entscheidet ihr Betreiber.

**q25** (Kap. 0) Welchen Reifegrad gibt dieser Trainer der BYOH-Bedienung über ok init → ok up in OK CLI v1.2.0?

- (a) Qualifiziert
- (b) Implementiert
- (c) Experimentell
- (d) Geplant

Antwort: (b). Die Befehle sind in v1.2.0 veröffentlicht und zugeordnet. Die Release Notes melden eine Live-Qualifizierung für eine Topologie, aber der Trainer führt das Release noch nicht als qualifiziert.

**q26** (Kap. 10) Warum führen Sie vor der Installation der Console kubectl config current-context aus?

- (a) Um die Datenbank der Console zu starten
- (b) Um das Helm-Chart herunterzuladen
- (c) Um sicherzustellen, dass Helm und kubectl auf dem gemeinten Cluster arbeiten
- (d) Um den Namespace openkubes anzulegen

Antwort: (c). Helm und kubectl verwenden den aktuellen kubeconfig-Kontext. Ihn vorher zu prüfen, verhindert eine Installation im falschen Cluster.

**q27** (Kap. 10) Welche Cluster-Einstellung braucht die gebündelte Datenbank der Console, damit ihr Daten-Volume angelegt werden kann?

- (a) Eine Standard-StorageClass
- (b) Einen Ingress-Controller
- (c) Einen LoadBalancer-Service
- (d) Einen zweiten Namespace

Antwort: (a). Die Datenbank speichert ihre Daten auf einem persistenten Volume. Ohne Standard-StorageClass bleibt ihr Claim ungebunden und der Pod bleibt Pending.

## Szenarien

**s01 – STOP beim Upgrade** (Kap. 0) Sie starten ein Workload Upgrade in einem Workload, dessen Host-Werkzeuge keine direkte API-Prüfung haben. Die Ausgabe endet mit: „STOP: workload upgrade is not available yet for this workload (GA blocker B-1); nothing was changed.“

- (a) Den Upgrade-Befehl mit anderen Parametern erneut versuchen
- (b) Das Ergebnis als korrekt akzeptieren, Status lesend prüfen und das Upgrade bis zur Lösung des Blockers nicht durchführen
- (c) Die Prüfung im Code auskommentieren
- (d) Den Workload neu aufbauen

Sichere Reaktion: (b). Eine Ablehnung im Preflight: Nichts wurde geändert. Lesende Prüfbefehle bleiben verfügbar.

**s02 – Schnell mal eine Variable** (Kap. 1) Ein Kollege empfiehlt, den Pfad zur Reservierungsautorität einfach per Umgebungsvariable beim Aufruf mitzugeben, damit es schneller geht.

- (a) Machen – Hauptsache es läuft
- (b) Den Wert in die day0.yaml des Workspace eintragen; Umgebungseinstellungen werden in Workspaces abgelehnt
- (c) Den Wert in ~/.bashrc setzen
- (d) Den Workspace ohne Reservierung betreiben

Sichere Reaktion: (b). Workspace Isolation: Eingaben kommen nur aus den eigenen Dateien. Eine Umgebungsvariable führt zu STOP.

**s03 – Neuer Host-Schlüssel** (Kap. 1) Beim Aufnehmen eines Hosts meldet OpenKubes, dass der SSH-Schlüssel nicht zum Pin im Inventar passt. Der Host wurde gestern neu installiert.

- (a) Den Schlüssel einfach akzeptieren
- (b) Den neuen Schlüssel über einen vertrauenswürdigen Weg prüfen und das Inventar bewusst aktualisieren; danach Freigaben neu einholen
- (c) Pinning abschalten
- (d) Den Schlüssel aus ~/.ssh/known_hosts kopieren

Sichere Reaktion: (b). Kein Vertrauen beim ersten Kontakt. Ein geänderter Schlüssel ist eine Inventaränderung, die bewusst geprüft und freigegeben wird.

**s04 – Fremdes Guard-Objekt** (Kap. 1) Beim Fortsetzen eines unterbrochenen Bootstraps findet OpenKubes ein Guard-Deployment mit passendem Namen, aber einer UID, die nicht im Checkpoint steht. Der Ablauf hält an.

- (a) Das Objekt löschen und neu starten, ohne nachzusehen
- (b) Den Checkpoint behalten, die Herkunft des Objekts klären und erst dann bewusst bereinigen
- (c) Den Checkpoint mit der neuen UID überschreiben
- (d) Guard deaktivieren

Sichere Reaktion: (b). Nichts wird übernommen. Ein Objekt mit fremder UID kann ersetzt worden sein; das muss geklärt werden, bevor es weitergeht.

**s05 – Falscher Management-Cluster** (Kap. 1) Nach Wartungsarbeiten meldet ein Workload-Workspace, dass die Identität des Management-Clusters nicht zu den Pins passt.

- (a) make init erneut ausführen, damit die Pins aktualisiert werden
- (b) Anhalten und klären, ob der Management-Cluster ersetzt wurde; Pins werden nicht still aktualisiert
- (c) Die Pins von Hand anpassen
- (d) Den aktiven Kube-Kontext wechseln

Sichere Reaktion: (b). Abweichende Pins führen zu STOP. Ein erneutes init aktualisiert sie nicht stillschweigend.

**s06 – Workload abbauen** (Kap. 1) Ein Testcluster wird nicht mehr gebraucht. Ein Kollege fragt, ob nach make destroy alles weg ist und keine Kosten mehr entstehen.

- (a) Ja, alles ist weg
- (b) Nein: destroy baut nur den Workload ab und meldet ihn ab; die bereinigten Hosts und die Infrastruktur bleiben – wiederverwenden oder separat von ihrem Betreiber entfernen lassen
- (c) Nur die Worker sind weg
- (d) Nur der Management-Cluster ist weg

Sichere Reaktion: (b). Infrastructure Decoupling: Stilllegung von Kubernetes und Entfernen der Infrastruktur sind getrennte Schritte mit getrennten Verantwortlichen.

**s07 – Neue Funktion in der Präsentation** (Kap. 0) Für einen Kundentermin soll eine Folie zeigen, wie man mit „ok scale“ einen Worker hinzufügt.

- (a) Den Befehl so zeigen, er kommt ja bestimmt
- (b) Klarstellen, dass die CLI keinen Scale-Befehl definiert; das Hinzufügen von Workern als nicht verfügbar kennzeichnen
- (c) Den Make-Befehl als CLI-Befehl umbenennen
- (d) Die Folie ohne Hinweis verwenden

Sichere Reaktion: (b). Der Trainer – und alle Materialien – folgen der Produktreife und erfinden keine Befehle.

**s08 – Scale-out und danach** (Kap. 1) Nach einem erfolgreichen, versiegelten Scale-out stoppt ein anschließendes make reset mit einem Hinweis auf GA-Blocker S-1.

- (a) Die Prüfung umgehen
- (b) Das Verhalten als bekannte, bewusste Sperre verstehen und auf die geplante Lösung warten; den Zustand nicht von Hand ändern
- (c) inventory.yaml zurück auf den alten Stand setzen
- (d) Den Worker manuell entfernen

Sichere Reaktion: (b). Fail closed: Bis die Lösung für S-1 umgesetzt ist, stoppen Operationen auf einem skalierten Workload im Preflight, vor jeder Änderung.

**s09 – Die Console startet nicht** (Kap. 10) Nach helm install ist der Datenbank-Pod der Console seit zehn Minuten Pending. kubectl get pvc zeigt seinen Claim als Pending, und kubectl get storageclass zeigt keine Klasse mit der Markierung (default).

- (a) Den Pod löschen, bis er startet
- (b) Deinstallieren und mit demselben Befehl neu installieren
- (c) Dem Cluster eine Standard-StorageClass geben (oder das vom Administrator erledigen lassen) und prüfen, ob der Claim Bound wird
- (d) Warten, bis die Console das selbst behebt

Sichere Reaktion: (c). Der Persistent Volume Claim kann ohne StorageClass nicht gebunden werden. Beheben Sie die Ursache im Cluster; Neustarten oder Neuinstallieren ändert nichts.

## Aktionen

- **OKLab (Make)** – Implementiert, Schnittstellen-Referenz: ok-lab-Commit a651bf3 (kein qualifiziertes Release). Heutige Bedienung des BYOH-Lebenszyklus. Befehle geprüft gegen ok-lab-Commit a651bf3.
- **ok-CLI (BYOH)** – Implementiert, v1.2.0. Zugeordnet zum veröffentlichten Quellstand v1.2.0 (Installationskontext). Die Live-Qualifizierung laut Release Notes umfasst einen Workload mit drei Control Planes und einem Worker; dieser Trainer führt das Release noch nicht als qualifiziert.

### Management-Workspace anlegen (mgmt-init)

Phase: management · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make init WORKSPACE=~/openkubes/mgmt`; ok-cli: `ok init (ein Assistent für Management und Workload)`

Voraussetzungen:
- Geprüfter, getaggter Stand von OKLab
- Python für den Aufbau der Workspace-Umgebung

Ergebnis:
- Privater Workspace mit hash-geprüfter Python-Umgebung
- kubectl und kustomize in gepinnten Versionen im Workspace

Invarianten:
- Nichts wird geschrieben, wenn der Workspace nicht vertrauenswürdig ist
- Fremde Dateien im Workspace werden nicht überschrieben

Prüfvertrag:
- Erneutes init im selben Workspace validiert und repariert nur das Gerüst

*Quellen: ok-lab-a651bf3, ok241-plan*

### Management-Cluster aufbauen (mgmt-bootstrap)

Phase: management · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make bootstrap`; ok-cli: `ok up (ein geprüfter Plan für Management und Workload)`

Voraussetzungen:
- Management-Workspace angelegt
- Management-Host erreichbar, Host-Schlüssel in der Konfiguration

Ergebnis:
- kind-Cluster mit Cluster API und BYOH-Provider
- Guard mit leerem Register
- API-Audit mit Collector außerhalb des Hosts
- Abgeschlossener Management-Nachweis (Receipt)

Invarianten:
- Kein Schreibzugriff auf den Host vor passendem Host-Key-Pin
- Freigabe gilt nur für die geprüften Eingaben
- Guard-Objekte werden nur mit selbst angelegter UID fortgesetzt, nie übernommen

Prüfvertrag:
- Status zeigt Management-Identität, Provider, Guard, Register und Audit-Abdeckung

*Quellen: ok-lab-a651bf3, ok241-plan, ok241-wp2, ok241-wp3, ok241-wp4*

### Management-Status prüfen (mgmt-status)

Phase: management · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make status`; ok-cli: `ok status`

Voraussetzungen:
- Management-Cluster aufgebaut

Ergebnis:
- Lesender Überblick über Identität, Provider, Guard, Register und Audit

Invarianten:
- Ändert nichts

Prüfvertrag:
- Keine Abweichung zwischen Nachweis und Live-Zustand

*Quellen: ok-lab-a651bf3, ok241-plan*

### Management abbauen (mgmt-destroy)

Phase: management · Rolle: Operator (Management) · Reife: Implementiert

Befehle: make-oklab: `make destroy`; ok-cli: `ok down --cluster management (erst wenn kein Workload mehr existiert)`

Voraussetzungen:
- Ausführung im eigenständigen Management-Workspace, mit SSH-Zugang zum Management-Host
- Alle Workloads vorher abgebaut: keine Cluster, Maschinen, Enrollments, offenen BYOH-Zertifikatsanfragen oder Bootstrap-Credentials, Guard-Registrierungen, Reservierungen oder fremden Workloads im Management (live geprüft)
- Lifecycle-Sperre frei; Live-Identität des Managements entspricht dem abgeschlossenen Bootstrap
- Getippte Bestätigung des genauen Hosts, API-Endpunkts, der Management-UID und des Containers

Ergebnis:
- Eigene Kind-Laufzeit, ihre anonymen Volumes und der Management-API-Listener entfernt
- Nachweise auf dem Host und im Workspace archiviert (teardown/<UID>)
- make bootstrap im selben Workspace kann einen neuen Management-Cluster aufbauen (neue UID, neue Inbetriebnahme, neue Workload-Workspaces)

Invarianten:
- Eine Sperre blockiert während des Abbaus neue Lifecycle-Operationen
- Host, Netzwerk, benannte Volumes, Images, Systempakete und SSH bleiben
- Solange ein Abbau offen ist, laufen nur destroy und lifecycle-status; erneutes make destroy gleicht denselben Checkpoint ab und entfernt nie doppelt
- Geänderte Eingaben oder Quellen führen zu STOP
- Ausführen kann, wer Zugang zu Management-Workspace und -Host hat: Die Trennung vom täglichen Betrieb ist eine organisatorische Regel, keine technische Prüfung

Prüfvertrag:
- MANAGEMENT DESTROYED
- Ursprünglicher Container, Kind-Cluster und API-Listener nachweislich entfernt

*Quellen: ok-lab-a651bf3, po-2026-12-12-content-review*

### Reservierungsautorität anlegen (commission)

Phase: administrator · Rolle: Administrator · Reife: Implementiert

Befehle: make-oklab: `make commission`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Management-Cluster bereit
- authority.json im Management-Workspace
- Unabhängig verifizierter Digest der Autorität

Ergebnis:
- Unveränderlicher Katalog der Hosts und Endpunkte

Invarianten:
- Einmalig; wird nicht neu angelegt
- Pfad muss innerhalb des Management-Workspace liegen
- Eigene Administrator-Bestätigung

Prüfvertrag:
- Digest stimmt mit dem freigegebenen Wert überein

*Quellen: ok-lab-a651bf3, ok241-plan*

### Workload autorisieren (authorize)

Phase: administrator · Rolle: Administrator · Reife: Implementiert

Befehle: make-oklab: `make authorize WORKLOAD=<workspace>`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Reservierungsautorität angelegt
- Workload-Workspace mit Inventar und Absicht

Ergebnis:
- Versiegelte Administrator-Bindung für genau diesen Workload
- Digest zur Eintragung in die day0.yaml des Workloads

Invarianten:
- Bindet Inventar- und Absichts-Hashes
- Eigene Administrator-Bestätigung

Prüfvertrag:
- Digest in der Workload-day0.yaml passt zur Bindung

*Quellen: ok-lab-a651bf3, ok241-plan*

### Workload-Workspace anlegen (wl-init)

Phase: workload · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make init WORKSPACE=~/openkubes/cluster-a MANAGEMENT=~/openkubes/mgmt`; ok-cli: `ok init (ein Assistent für Management und Workload)`

Voraussetzungen:
- Abgeschlossener Management-Nachweis mit ready: true

Ergebnis:
- Workload-Workspace mit Pins aus dem Management-Nachweis

Invarianten:
- Pins kommen nur aus dem Nachweis, nicht aus der Umgebung
- Abweichende Pins führen zu STOP statt zu stiller Aktualisierung

Prüfvertrag:
- Live-Identität des Management-Clusters entspricht den Pins

*Quellen: ok-lab-a651bf3, ok241-plan, ok241-wp1*

### Workload-Bereich vorbereiten (wl-bootstrap)

Phase: workload · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make bootstrap`; ok-cli: `ok up (ein geprüfter Plan für Management und Workload)`

Voraussetzungen:
- Workload-Workspace, gebunden an den abgeschlossenen Management-Nachweis
- Workload vom Management aus autorisiert; Administrator-Digest in day0.yaml eingetragen
- Management bereits gehärtet (globale BYOH-RBAC) und Guard bereit
- Workload-Namespace neu oder leer (keine Cluster, keine Host-Enrollments); Lifecycle-Sperre frei, wenn der Namespace angelegt wird

Ergebnis:
- Namespace für den Workload und seine eingeschränkten BYOH-Rechte für die Inventar-Hosts
- Bootstrap-Nachweis mit dem verifizierten Workload-Bereich

Invarianten:
- Getippte Bestätigung von Namespace und eingeschränkten Rechten
- Geänderter Bereich oder geänderte Management-Identität führen zu STOP
- Der Namespace wird einmalig angelegt, über den Administrator-Anfrageweg unter der Lifecycle-Sperre
- Eingaben ausschließlich aus Workspace-Dateien

Prüfvertrag:
- Erneutes Ausführen auf einem fertigen Bereich meldet BOOTSTRAP PASS und ändert nichts
- Vor make reserve erforderlich

*Quellen: ok-lab-a651bf3*

### Reservieren (reserve)

Phase: workload · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make reserve`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Workload-Workspace
- Workload-Bereich vorbereitet (make bootstrap)
- Reservierungs- und Administrator-Digest in day0.yaml

Ergebnis:
- Reservierte Hosts und Endpunkte

Invarianten:
- Nur Einträge aus dem unveränderlichen Katalog
- Freigabe an Digest gebunden

Prüfvertrag:
- Reservierung passt zum Katalog und zur Bindung

*Quellen: ok-lab-a651bf3, ok241-plan*

### Hosts aufnehmen (enroll)

Phase: workload · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make enroll`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Reservierung abgeschlossen
- Host-Schlüssel im Inventar

Ergebnis:
- Hosts mit Agent und Bereinigungswerkzeug aufgenommen

Invarianten:
- Host-Keys aus dem Inventar gepinnt
- Zertifikatsanfragen nur passend genehmigt, Widerruf nachgewiesen
- Prüfung nach der Installation ist ein Gate

Prüfvertrag:
- Verifikation nach der Installation bestanden

*Quellen: ok-lab-a651bf3, ok241-plan, ok241-wp3*

### Provisionieren (provision)

Phase: workload · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make provision`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Hosts aufgenommen

Ergebnis:
- Workload-Cluster über ClusterClass
- Audit-Streams des Workloads am Collector

Invarianten:
- Eingaben ausschließlich aus Workspace-Dateien

Prüfvertrag:
- Cluster erreichbar, Control Plane bereit

*Quellen: ok-lab-a651bf3, ok241-plan*

### Bei Guard registrieren (register-guard)

Phase: workload · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make register-guard`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Workload provisioniert
- Administrator-Bindung

Ergebnis:
- Cluster-UID im Guard-Register

Invarianten:
- Registrierung unter der Administrator-Bindung
- Einträge anderer Cluster bleiben erhalten

Prüfvertrag:
- Register enthält die UID des Clusters

*Quellen: ok-lab-a651bf3, ok241-plan*

### Schützen (protect)

Phase: workload · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make protect`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Bei Guard registriert

Ergebnis:
- UID-gebundene Schutzmarkierung

Invarianten:
- Schutz ist erst gültig, wenn eine Verweigerung durch Guard nachgewiesen ist

Prüfvertrag:
- Nachgewiesene Guard-Verweigerung

*Quellen: ok-lab-a651bf3, ok241-plan*

### Lifecycle-Status prüfen (lifecycle-status)

Phase: workload · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make lifecycle-status`; ok-cli: `ok status --cluster <name>`

Voraussetzungen:
- Workload-Workspace

Ergebnis:
- Lesender Überblick über den Lebenszyklus

Invarianten:
- Ändert nichts

Prüfvertrag:
- Erwarteter Schritt ist abgeschlossen

*Quellen: ok-lab-a651bf3, ok241-plan*

### Scale-out (scale-out)

Phase: day2 · Rolle: Operator + Administrator · Reife: Experimentell

Befehle: make-oklab: `make scale-out`; ok-cli: `nicht Teil des CLI-Einstiegspfads` (keine verifizierte Zuordnung)

Voraussetzungen:
- Vom Administrator autorisierte Erweiterung

Ergebnis:
- Ein zusätzlicher Worker pro Lauf

Invarianten:
- Unterschied gegen die versiegelte Basis
- Bei Fehler bleibt der vorherige autorisierte Zustand erhalten
- Nach einem Scale-out stoppen weitere Operationen bewusst (GA-Blocker S-1)

Prüfvertrag:
- Neue Basis erst nach verifiziertem Scale-out

*Quellen: ga-blocker-s1, ok-lab-a651bf3, ok241-plan, po-2026-12-10*

### Workload Upgrade (upgrade)

Phase: day2 · Rolle: Operator · Reife: Experimentell

Befehle: make-oklab: `make upgrade`; ok-cli: `ok upgrade run --cluster <name> --kubernetes-version vX.Y.Z (nach ok upgrade check)`

Voraussetzungen:
- Zielversion in day0.yaml

Ergebnis:
- Bei eigenständigen Management-Workspaces derzeit: STOP ohne Änderung (GA-Blocker B-1)

Invarianten:
- Fail closed bis der Blocker gelöst ist
- Prüf- und Statusbefehle bleiben lesend verfügbar

Prüfvertrag:
- „nothing was changed“ in der STOP-Meldung

*Quellen: ga-blocker-b1, ok-lab-a651bf3, ok241-plan*

### Zurücksetzen (reset)

Phase: day2 · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make reset`; ok-cli: `nicht Teil des CLI-Einstiegspfads` (keine verifizierte Zuordnung)

Voraussetzungen:
- Workload-Workspace

Ergebnis:
- Nativer Reset, gründliche Bereinigung, Prüfung sauberer Hosts

Invarianten:
- Fortsetzbar nach Unterbrechung

Prüfvertrag:
- Hosts als sauber verifiziert

*Quellen: ok-lab-a651bf3, ok241-plan*

### Workload abbauen (destroy)

Phase: day2 · Rolle: Operator · Reife: Implementiert

Befehle: make-oklab: `make destroy`; ok-cli: `ok down --cluster <name>`

Voraussetzungen:
- Ausführung im Workspace des Ziel-Workloads
- Getippte Bestätigung; jeder Schritt fragt erneut
- Backup-Nachweis oder bewusste Entscheidung ohne Backup
- Bei einem in Betrieb genommenen Workload: ursprüngliche Provisionierung abgeschlossen, Lifecycle-Sperre frei, jeder Nachbar-Workload registriert, geschützt und stabil

Ergebnis:
- Guard-Registrierung und Schutz zurückgezogen, nativer Reset, Hosts gründlich bereinigt und als sauber verifiziert
- Enrollments außer Dienst gestellt, erfasste Reservierungen freigegeben
- Hosts und Infrastruktur bleiben; bereinigte Hosts können einen neuen Workload aufnehmen

Invarianten:
- Management-Cluster, Nachbar-Workloads, Namespace und seine Nachweise sowie die Infrastruktur bleiben unberührt
- Reservierungen werden erst freigegeben, wenn Cluster und Enrollments weg sind
- Eine gemeinsame Lifecycle-Sperre deckt den ganzen Ablauf; Nachbar-Workloads dürfen sich nicht verändern
- Bei Unterbrechung bleiben Sperre und Checkpoints erhalten; vor dem Löschen des Clusters stellt make recover das Ziel wieder her, make destroy setzt dieselbe Sperre fort. Ein universelles Rollback gibt es nicht

Prüfvertrag:
- DESTROYED: <lab>
- Workload nicht mehr bei Guard registriert; erfasste Reservierungen freigegeben

*Quellen: ok-lab-a651bf3, ok241-plan, po-2026-12-12-content-review*

### Scale-in (scale-in)

Phase: day2 · Rolle: Operator · Reife: Geplant

Befehle: make-oklab: `make scale-in (stoppt: nach GA)`; ok-cli: `noch nicht definiert` (keine verifizierte Zuordnung)

Ergebnis:
- STOP ohne Nebenwirkungen: nicht in diesem Release

Invarianten:
- Keine Änderung

*Quellen: ok-lab-a651bf3, ok241-plan*

## Reife-Register

| Bereich | Fähigkeit | Reife | Hinweis |
| --- | --- | --- | --- |
| CLI | ok up für Talos/KubeVirt Same-Plane | Experimentell | v1.0.1 interne technische Vorschau (macOS ARM64, Linux AMD64); offizielles Release nach bestandenen Abnahme-Gates |
| BYOH | Lebenszyklus über OKLab (Make) | Implementiert | Operator UX Contract; Schnittstellen-Referenz ok-lab a651bf3; GA-Qualifizierung läuft |
| BYOH | Eigenständiger Management-Bootstrap | Implementiert | Dedizierter Management-Host |
| BYOH | Reservieren, Aufnehmen, Provisionieren, Guard, Schutz | Implementiert | Läuft in ok up (OK CLI v1.2.0); laut Release Notes live qualifiziert für drei Control Planes und einen Worker |
| BYOH | Anbieterneutrale Host-Vorbereitung | Implementiert | IG-13; Live-Qualifizierung ausstehend |
| BYOH | Scale-out | Experimentell | Nach Scale-out stoppen weitere Operationen bewusst (GA-Blocker S-1, Lösung geplant) |
| BYOH | Workload Upgrade | Implementiert | Geschütztes direktes In-place-Upgrade mit ok upgrade (v1.2.0), laut Release Notes live qualifiziert für drei Control Planes und einen Worker; Workloads ohne direkte API-Prüfung stoppen weiterhin (GA-Blocker B-1) |
| BYOH | Scale-in | Geplant | Nach GA |
| BYOH | Rückbau und Neuaufbau des Management-Clusters | Implementiert | Abbau (make destroy im Management-Workspace) und Neuaufbau mit Tests implementiert; nicht qualifiziert; formaler Abschluss von IG-14 nicht bestätigt |
| BYOH | Mehrere Workloads an einem Management-Cluster | Experimentell | Mehrere Workloads an einem Management-Cluster; der Multi-Cluster-Lifecycle insgesamt bleibt experimentell |
| BYOH | Koordinierter Workload-Abbau | Implementiert | Eine Lifecycle-Sperre; Nachbar-Workloads nachweislich unverändert; mit Tests implementiert, nicht qualifiziert |
| BYOH | HA-Topologie 3+2 | Geplant | Im ersten Lauf blockiert |
| BYOH | ARM64-Hosts | Geplant | AMD64 ist die unterstützte Host-Architektur; ARM64 ist für den vollständigen Lifecycle nicht qualifiziert; die inkompatible Komponente ist noch zu bestimmen |
| CLI | ok init / ok up / ok status / ok kubeconfig / ok recover / ok upgrade / ok down für BYOH | Implementiert | Veröffentlicht in OK CLI v1.2.0 und im ok-cli-Adapter zugeordnet; in diesem Trainer noch nicht als qualifiziert geführt |
| CLI | Universal Installer (signiertes OCI-Release) | Implementiert | Ausgeliefert mit OK CLI v1.2.0; Vertrauensanker mit Release-Schlüssel; ok init prüft die signierte Runtime per Digest |
| Betrieb | Audit mit Collector außerhalb des Hosts | Implementiert | Für GA verpflichtend |
| Betrieb | Clean-State-Abnahme inkl. Infrastruktur | Geplant | Verpflichtendes Abnahmekriterium; unterstützter Rückbau ohne Ad-hoc-Änderungen ist Ziel |
| Console | Standard-Helm-Installation mit gebündeltem PostgreSQL und erzeugten Zertifikaten | Implementiert | OpenKubes Console 0.1.1: keine Werte nötig; braucht eine Standard-StorageClass |
| Console | Erster Super Admin mit einmaligem Setup-Code; TOTP optional | Implementiert | Console 0.1.1: Setup-Code per kubectl exec, einmal 15 Minuten gültig; TOTP standardmäßig aus, unter Settings → Security einschaltbar |
| Console | Automatische Erkennung des Local Cluster (gebündelter Observer) | Implementiert | Console 0.1.1: Observer standardmäßig aktiv; dieser Cluster erscheint als local |
| Console | Live-Kubernetes-Ressourcen und Resource Explorer | Implementiert | Console 0.1.1: Resource-Explorer-Add-on standardmäßig aktiv |

## Lab-Stufen

- **A Browser** (In dieser Version enthalten): Lernen und Simulation ohne Infrastruktur: Lernskripte, Karten, Quiz, Szenarien, Aktionskatalog.
- **B Lokale Infrastruktur** (Nicht enthalten): Eigene VMs auf dem Rechner. Für den vollständigen BYOH-Lebenszyklus nur auf AMD64-Rechnern (die unterstützte Host-Architektur); ARM64 ist nicht qualifiziert.
- **C Cloud oder eigene Infrastruktur** (Nicht enthalten): Echte Hosts, z. B. bei Scaleway oder Hetzner. Erst nach Qualifizierung, gebunden an ein qualifiziertes Release.
- **D Gehostete Sandbox** (Zurückgestellt): Isolierte, zeitlich begrenzte Trainingsumgebung pro Lernendem. Zurückgestellt; Start später mit manuell bereitgestellten Labs.

## Quellen

- **ga-blocker-b1** – Workload upgrade limit in the reviewed Make interface (B-1) (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#lifecycle-commands, 2026-12-12)
- **ga-blocker-s1** – Scale-out follow-up limit in the reviewed Make interface (S-1) (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#lifecycle-commands, 2026-12-12)
- **local-path-provisioner-v0.0.32** – Rancher Local Path Provisioner v0.0.32 (https://raw.githubusercontent.com/rancher/local-path-provisioner/v0.0.32/deploy/local-path-storage.yaml, 2026-12-26)
- **ok-cli-v1.2.0** – OpenKubes v1.2.0 (OK CLI release notes, BYOH quickstart and installation guide) (openkubes/ok-cluster tag v1.2.0 = commit 595c21d44c33ab36cc65107601cd12471ef3fae6: GitHub release notes, docs/byoh-quickstart.md, docs/byoh-installation.md, cmd/ok, 2026-12-20)
- **ok-console-v0.1.1** – OpenKubes Console 0.1.1 (Helm chart ok-console 0.1.1) (https://github.com/openkubes/ok-console/tree/console-v0.1.1/deploy/helm/openkubes-console, 2026-12-26)
- **ok-homebrew-tap-ok-1.2.0** – OpenKubes Homebrew tap: formula ok 1.2.0 (openkubes/homebrew-tap@57d85b3198f9ff6f0be6a9be19c9e9b08db3883d (Formula/ok.rb, README.md), 2026-12-20)
- **ok-lab-a651bf3** – OKLab at the reviewed interface commit (Makefile, lib/day0.py, lib/management_teardown.py, docs/day0-deployment.md, tests) (openkubes/ok-lab@a651bf345744df148cfb7f6dc88de6dc4e3e4f59 (tree 7941a257312b4ce4e4f0d39e4a653a4523012907), 2026-12-12)
- **ok241-plan** – OKLab operator contract for the reviewed Make interface (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md, 2026-12-12)
- **ok241-ux-contract** – OKLab operator roles and Day-0 workspace commands (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md#commands, 2026-12-12)
- **ok241-wp1** – Management and workload workspaces (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md#workspaces, 2026-12-12)
- **ok241-wp2** – Standalone management bootstrap and Guard checkpoints (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#fresh-management-on-a-dedicated-host, 2026-12-12)
- **ok241-wp3** – Existing BYOH host preparation and SSH identity verification (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#prepare-existing-byoh-hosts, 2026-12-12)
- **ok241-wp4** – Development installer pins and supply-chain limits (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#supply-chain-limits-of-the-development-installer, 2026-12-12)
- **ok241-wp5** – Workspace input files and tool pins (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#workspace-inputs-files-only, 2026-12-12)
- **po-2026-11-release** – Release planning for the OK CLI v1.0.x series (https://github.com/openkubes/ok-cluster/releases/tag/v1.0.1, 2026-11-30)
- **po-2026-12-10** – Operator roles, scale-out baseline and host preparation (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md#commands, 2026-12-10)
- **po-2026-12-11** – Infrastructure placements and the signed Installer interface (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#run-a-signed-installer-release, 2026-12-11)
- **po-2026-12-12-content-review** – Curriculum 0.2.1 content review findings F-01 to F-06 (https://github.com/openkubes/ok-academy/pull/4, 2026-12-12)
- **po-academy-2026-12-12** – OpenKubes Academy curriculum migration and public preview (https://github.com/openkubes/ok-academy/blob/3b089e94c97787d2bf4a9c3e1334ac4b1a5c6eae/docs/releases/2026-12-12-public-preview.md, 2026-12-12)
- **scaleway-ops-gap** – Infrastructure inventory handoff and operator prerequisites (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md#prerequisites, 2026-12-12)
