# OpenKubes Academy – Operator Curriculum (de)

Curriculum 0.3.6 · Stand 2026-12-28 · bundle format 1 · Inhalte CC BY 4.0

> Maschinenlesbare Quelle: academy.de.json. Diese Datei ist eine Lesefassung für KI-Tutoren und Menschen. Befehle nur aus dem Abschnitt „Aktionen“ verwenden; für die ok-CLI gibt es noch keine Befehlszuordnungen.

## Reifegrade

- **Qualifiziert** – Für ein bestimmtes Release unabhängig abgenommen. Nur darauf werden praktische Labs gebunden.
- **Implementiert** – Code ist vorhanden und getestet, aber noch nicht unabhängig für ein Release qualifiziert.
- **Experimentell** – Proof of Concept oder technische Vorschau. Verhalten und Bedienung können sich noch ändern.
- **Geplant** – Richtung entschieden oder vorgesehen, aber noch nicht gebaut. Der Trainer beschreibt hier nur das Ziel, keine Bedienung.

Praktische Labs werden nur an OpenKubes-Releases gebunden, die dieser Trainer als qualifiziert führt. OpenKubes BYOH v1.2.4 ist für seinen dokumentierten HA-Quickstart-Lebenszyklus qualifiziert, dem die Kapitel 2–9 auf Ihren eigenen Hosts folgen. Recovery, unterbrechungsfreie Upgrades und andere Plattformen oder Topologien liegen außerhalb dieses Umfangs. Der Trainer bietet keine gehosteten Live-Labs.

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

> **Reife: Qualifiziert:** „One Command“ ist die Zielrichtung. Für BYOH ist die OpenKubes CLI v1.2.4 (`ok init` → `ok up`) veröffentlicht und im qualifizierten Umfang des HA Quickstarts produktionsreif. Funktionen außerhalb dieses Umfangs behalten ihre eigene Reifestufe.

*Quellen: po-2026-12-11*

### 0.2 Zwei Infrastrukturmodelle

OpenKubes kennt derzeit zwei Wege, Cluster bereitzustellen. Beide sollen künftig über dieselbe CLI laufen, unterscheiden sich aber grundlegend darin, woher die Hosts kommen.

#### Talos/KubeVirt Same-Plane

Cluster entstehen als virtuelle Maschinen (KubeVirt) mit dem Betriebssystem Talos auf einer vorhandenen Plattform. Bedienung: `ok up` bzw. `ok up -f cluster.yaml`. Der Management-Cluster wird immer ausdrücklich ausgewählt, nie aus dem gerade aktiven Kube-Kontext übernommen.

> **Reife: Qualifiziert:** Die CLI v1.0.1 ist das erste Community Release für macOS ARM64, macOS AMD64 und Linux AMD64. Die Abnahme umfasst einen vollständigen Same-Plane-Lebenszyklus auf einem bereits vorbereiteten Management-Cluster. Der Multi-Cluster-Lebenszyklus ist nicht qualifiziert, v1.0.1 ist nicht für Produktion zertifiziert, und die Artefakte sind weder signiert noch notarisiert oder attestiert.

#### Bring Your Own Host (BYOH)

Das Team bringt vorhandene Ubuntu-Hosts mit. Ein Management-Cluster nimmt diese Hosts auf und baut daraus Workload-Cluster. OpenKubes legt die Hosts selbst nicht an – das ist ein eigener Schritt außerhalb von OpenKubes.

> **Reife: Qualifiziert:** BYOH ist in OKLab implementiert, das als Engine dient. Mit OpenKubes BYOH v1.2.4 bedienen Sie es mit `ok init` → `ok up`. Der v1.2.4 HA Quickstart ist für seinen dokumentierten Lebenszyklus-Umfang qualifiziert: fünf Hosts mit Ubuntu 24.04 (Management, drei Control Planes, ein Worker). Die Kapitel 2–9 zeigen ihn Schritt für Schritt.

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
Operator-Arbeitsplatz (Make (OKLab-Schnittstelle), ok-CLI v1.2.4, Workspaces)
  ── SSH, gepinnt ──► Management-Host: Management-Cluster (kind) = Cluster API, BYOH-Provider, Guard, API-Audit
                    └─► Audit-Collector (außerhalb des Management-Hosts)
  ── Lebenszyklus ──► Workload-Cluster: Host 1: Control Plane, Host 2: Worker (Ubuntu · AMD64, BYOH-Agent)
```
*Minimal-Topologie 1+1. Arbeitsplatz-, Management- und Host-Architektur sind getrennte Fragen; AMD64 ist die unterstützte BYOH-Host-Architektur; ARM64-Hosts sind nicht qualifiziert.*

- **Operator-Arbeitsplatz:** der Rechner, auf dem der Operator arbeitet. Von hier läuft die veröffentlichte `ok`-CLI v1.2.4; ihr Ablauf `ok init` → `ok up` ist im dokumentierten Umfang des HA Quickstarts qualifiziert. Die Make-Schnittstelle von OKLab ist die historische Schnittstellen-Referenz der Engine, wird getrennt dokumentiert und ist nicht qualifiziert.
- **Management-Host:** ein eigener Host, auf dem der Management-Cluster läuft.
- **Management-Cluster:** steuert den Lebenszyklus der Workload-Cluster.
- **Workload-Hosts:** die mitgebrachten Ubuntu-Hosts, aus denen Control Plane und Worker eines Workload-Clusters werden.
- **Workload-Cluster:** der Kubernetes-Cluster, auf dem später die Anwendungen laufen.

Wichtig: Diese Bausteine können unterschiedliche Prozessorarchitekturen haben. Die CLI läuft z. B. auf einem Mac mit ARM64, während AMD64 die unterstützte BYOH-Host-Architektur ist und ARM64-Hosts nicht qualifiziert sind. Arbeitsplatz-, Management- und Host-Architektur sind drei getrennte Fragen.

*Quellen: ok241-plan, scaleway-ops-gap*

### 1.2 Der Management-Cluster

Im BYOH-Modell ist der Management-Cluster **von sich aus** für den Lebenszyklus der Workload-Cluster verantwortlich. Er wird eigenständig auf einem dedizierten Management-Host aufgebaut, unabhängig von irgendeinem Workload.

Beim Bootstrap des Management-Clusters passiert unter anderem:

- Der Host-Schlüssel des Management-Hosts wird aus der Konfiguration gepinnt.
- Der Host wird vorbereitet (Container-Laufzeit, Systemeinstellungen).
- Benötigte Artefakte werden beschafft und verifiziert.
- Ein kind-Cluster mit Cluster API und dem BYOH-Provider entsteht.
- Guard wird mit leerem Register installiert.
- Kubernetes-API-Audit wird eingerichtet; die Logs bleiben standardmäßig auf den auditierten Hosts, ein externer Collector ist optional.

> **Reife: Implementiert:** Der Abbau eines exklusiv genutzten, leeren Management-Clusters mit `ok down --cluster management` ist Teil des qualifizierten v1.2.4 Quickstarts. Der anschließende Neuaufbau eines Management-Clusters (OKLab: `make destroy` im Management-Workspace, danach `make bootstrap`, mit neuer Identität) ist implementiert, aber nicht qualifiziert.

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

> **Reife: Implementiert:** Mit OK CLI v1.2.4 werden die Workspaces für Sie angelegt und je Installationskontext geführt: `ok init` bereitet den Management-Workspace vor (Schritt 4), `ok up` den Workload-Workspace (Schritt 5). Die darunterliegende OKLab-Schnittstelle ist `make init WORKSPACE=…` bzw. mit `MANAGEMENT=…` für einen Workload.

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

> **Reife: Qualifiziert:** Universal Installer: OpenKubes BYOH v1.2.4 liefert die CLI mit ihrer signierten Runtime aus. `ok installer verify` prüft die Runtime per Digest gegen den Vertrauensanker der CLI, und `ok init` verwendet genau diese Runtime. Qualifiziert im Umfang des v1.2.4 HA Quickstart. Die Apple-Notarisierung steht noch aus.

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

> **Reife: Qualifiziert:** Die anbieterneutrale Host-Vorbereitung (OKLab, IG-13) ist im BYOH v1.2.4 HA Quickstart (`make discover`, `make ready`) auf fünf Hosts mit Ubuntu 24.04 qualifiziert.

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

> **Reife: Experimentell:** Day-2-Funktionen sind teilweise noch blockiert: Ein Workload nach Scale-out stoppt bewusst (GA-Blocker S-1), Workload Upgrade stoppt bei Workloads, deren Host-Werkzeuge keine direkte API-Prüfung haben (GA-Blocker B-1; das geschützte `ok upgrade` aus v1.2.4 deckt die übrigen ab), Scale-in kommt nach GA.

*Quellen: ok241-plan, ga-blocker-s1, ga-blocker-b1*

## Kapitel 2: Schritt 1 · ok-CLI installieren (Platzhalter)

**Lernziele:**

- Werkzeuge auf dem Admin Node vorbereiten
- Paket herunterladen und Prüfsumme kontrollieren
- CLI und signierte Runtime installieren

### 2.1 Schritt 1: ok-CLI installieren

Dieser Quickstart baut mit dem veröffentlichten OpenKubes BYOH v1.2.4 einen hochverfügbaren Kubernetes-Cluster auf Ihren eigenen Hosts. Gehen Sie die Schritte der Reihe nach durch und nutzen Sie am Ende jedes Schritts „Weiter“. Alle Befehle geben Sie auf Ihrem **Admin Node** ein, dem Rechner, von dem aus Sie arbeiten. Auf den Hosts melden Sie sich nie von Hand an, außer um in Schritt 3 ihre SSH-Fingerprints abzulesen.

#### Der ganze Weg im Überblick

- Schritt 1: Ein Befehl installiert alles (diese Seite).
- Schritt 2: in den Workspace wechseln und `hosts.yaml.tpl` nach `hosts.yaml` kopieren.
- Schritt 3: die IP-Adressen Ihrer Server eintragen, dann `make quickstart` ausführen.
- Schritt 4: `ok init` speichert Ihre Installation.
- Schritt 5: `ok up` baut den Cluster.
- Schritt 6: `ok kubeconfig` und `kubectl get nodes`.

#### Was Sie brauchen

- Einen Admin Node: Linux amd64, Linux arm64 oder einen Mac mit Apple Silicon, mit normalem Benutzerkonto (nicht root) und einer Netzwerkroute zu Ihren Hosts.
- Fünf Hosts mit Ubuntu 24.04 amd64: ein Management-Host, drei Control Planes und ein Worker. Schritt 3 listet alles, was sie brauchen.
- Eine private IPv4-Adresse für das Kubernetes-API-Frontend vor den drei Control Planes. Schritt 3 erklärt es.

#### Werkzeuge auf dem Admin Node installieren

Admin Node mit Ubuntu oder Debian:

```sh
sudo apt-get update
sudo apt-get install -y git make python3 ruby openssh-client jq curl tar iproute2
```

kubectl, der Kubernetes-Client, nur für Ihren Benutzer installiert:

```sh
arch=$(dpkg --print-architecture)
mkdir -p ~/.local/bin
curl -fLo /tmp/kubectl "https://dl.k8s.io/release/v1.36.6/bin/linux/$arch/kubectl"
curl -fLo /tmp/kubectl.sha256 "https://dl.k8s.io/release/v1.36.6/bin/linux/$arch/kubectl.sha256"
echo "$(cat /tmp/kubectl.sha256)  /tmp/kubectl" | sha256sum -c - && install -m 0755 /tmp/kubectl ~/.local/bin/kubectl
```

Auf einem Mac führen Sie `xcode-select --install` für Git, Make und Python 3 aus, danach `brew install jq kubectl`. Ruby, OpenSSH, curl und tar sind in macOS bereits enthalten.

#### OpenKubes installieren

Ein Befehl installiert die ok-CLI, die signierte BYOH-Runtime und Ihren Workspace `~/openkubes/byoh-v1.2.4` mit `Makefile`, Host-Werkzeugen und der Vorlage für `hosts.yaml`. Führen Sie ihn als normaler Benutzer aus, nicht mit sudo.

```sh
curl -fsSL https://get.openkubes.ai/ok-cli | sh
export PATH="$HOME/.local/bin:$PATH"
ok version
```

`ok version` muss `v1.2.4 1f38b2da92275930a4aea453ae4cfb96a0e95d36` ausgeben. Der Installer endet mit `OpenKubes BYOH v1.2.4 is ready.` und zeigt die nächsten Befehle.

Der Installer lädt das offizielle v1.2.4-Paket, prüft dessen SHA-256 gegen einen im Installer festgelegten Wert und startet dann die Installer des Pakets selbst: Sie prüfen jede Datei, installieren die CLI nach `~/.local` und verifizieren die signierte Runtime. So lesen Sie den Installer vor dem Ausführen:

```sh
curl -fsSLo ok-cli.sh https://get.openkubes.ai/ok-cli
less ok-cli.sh
sh ok-cli.sh
```

> **Merksatz:** Lieber jeden Schritt von Hand? Die Seite `byoh-v1.2.4.html` dieses Trainers zeigt den manuellen Download und die Prüfung des Pakets aus dem qualifizierten Quickstart. Homebrew (`brew install openkubes/tap/ok`) installiert nur die CLI; der Quickstart braucht zusätzlich Runtime und Workspace aus dem Installer. Auf einem Mac steht die Apple-Notarisierung noch aus: Lassen Sie Gatekeeper eingeschaltet.

> **Reife: Qualifiziert:** OpenKubes BYOH v1.2.4 HA Quickstart, für seinen dokumentierten Lebenszyklus: Download und Prüfung, Konfiguration, make ready, ok init, ok up, kubeconfig, geschütztes Upgrade und Abbau. Umfang: Operator-Rechner mit Linux amd64/arm64 oder Apple Silicon, fünf Hosts mit Ubuntu 24.04 und ein externes TCP-6443-Frontend. Recovery, durchgehende API-Verfügbarkeit während Upgrades und andere Plattformen oder Topologien liegen außerhalb des qualifizierten Umfangs.

*Quellen: ok-byoh-v1.2.4*

## Kapitel 3: Schritt 2 · Workspace (Platzhalter)

**Lernziele:**

- Jede Sitzung im Workspace beginnen
- Wissen, woher jede Konfigurationsdatei stammt
- Installationskontext und Cluster unterscheiden

### 3.1 Schritt 2: Workspace vorbereiten

Ihr Workspace ist der Ordner, den der Installer in Schritt 1 angelegt hat: `~/openkubes/byoh-v1.2.4`. Alle weiteren Befehle laufen darin, und alles, was Sie konfigurieren oder erzeugen, bleibt darin.

#### Hier beginnen, in jedem neuen Terminal

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
ok version
```

`cluster` ist der Name Ihres Clusters. Er muss zur Zeile `cluster:` in `hosts.yaml` passen; behalten Sie `first-byoh`. `out` ist der Ordner, in den Schritt 3 die erzeugten Dateien schreibt. Jeder weitere Schritt beginnt mit diesem Block, sodass Sie unterbrechen und an einem anderen Tag weitermachen können.

#### Was im Workspace liegt

```sh
ls
```

- `hosts.yaml.tpl`: die Vorlage für Ihre Host-Liste. Sie kopieren sie nach `hosts.yaml` und bearbeiten nur diese Kopie.
- `Makefile`, `quickstart.py`, `prepare_host.py`: die Host-Prüfungen, die Sie in Schritt 3 mit `make quickstart` ausführen.
- `out/first-byoh/`: entsteht in Schritt 3. Er enthält `hosts.yaml` und `installation.json`, erzeugt aus Ihren geprüften Hosts. Bearbeiten Sie diese beiden Dateien nie.
- `upgrade-check.yaml`: ein optionaler Test-Workload für Schritt 7.
- `install.sh`, `cli/`, `runtime/`, `release.digest`, `SHA256SUMS`: was Schritt 1 installiert und geprüft hat.
- `TRAINER.md` und `README.md`: derselbe Quickstart, mit dem Paket ausgeliefert.

#### Host-Datei anlegen

```sh
test -f hosts.yaml || cp hosts.yaml.tpl hosts.yaml
chmod 600 hosts.yaml
ls -l hosts.yaml
```

`hosts.yaml` darf nur für Sie lesbar sein. Sie füllen sie in Schritt 3 aus.

#### Kontext und Cluster sind zwei verschiedene Dinge

In Schritt 4 speichert `ok init` in Ihrer Benutzerkonfiguration auf dem Admin Node einen **Installationskontext** namens `first-byoh`: die geprüften Eingaben, die gepinnte Runtime und einen Management-Workspace. Zu diesem Zeitpunkt existiert noch kein Kubernetes-Cluster, und auf Ihren Hosts hat sich nichts geändert. Erst `ok up` in Schritt 5 baut die Cluster. `ok context` listet Ihre Kontexte; `ok context paths` zeigt, wo ein Kontext seine Eingaben, Logs und Nachweise ablegt.

*Quellen: ok-byoh-v1.2.4*

## Kapitel 4: Schritt 3 · Hosts, SSH-Zugang und Voraussetzungen (Platzhalter)

**Lernziele:**

- Host- und API-Adressen in hosts.yaml eintragen
- SSH-Zugang einrichten und Host-Identitäten prüfen
- Hosts vorbereiten und Installationsdateien erzeugen

### 4.1 Schritt 3: Hosts, SSH-Zugang und Voraussetzungen

OpenKubes legt keine Maschinen an. In diesem Schritt tragen Sie die IP-Adressen Ihrer fünf Server ein, geben dem Admin Node SSH-Zugang und lassen `make quickstart` alles prüfen und vorbereiten. Am Ende existieren zwei erzeugte Dateien; installiert ist noch nichts.

#### Hier beginnen

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### IP-Adressen eintragen

`hosts.yaml` ist zu Beginn eine Kopie dieser Vorlage:

```sh
# Copy to hosts.yaml. Replace these examples with your own addresses and keep host-local audit by default.
format: ok-byoh-quickstart/v1
cluster: first-byoh
ssh_user: ubuntu
management:
  guest_ip: 10.40.0.10
  # ssh_endpoint: management-vpn.example.test
api_ip: 10.40.0.30
control_plane:
  - guest_ip: 10.40.0.11
  - guest_ip: 10.40.0.12
  - guest_ip: 10.40.0.13
worker:
  guest_ip: 10.40.0.14
```

Ändern Sie nur die IP-Adressen: Management-Host, `api_ip` (das API-Frontend, unten erklärt), die drei Control Planes und den Worker. Alles andere bleibt. `ssh_user` ändern Sie nur, wenn sich Ihre Server mit einem anderen Login als `ubuntu` anmelden.

```sh
nano hosts.yaml
```

- Verwenden Sie die private IPv4-Adresse jedes Servers.
- `api_ip` darf nicht die Adresse eines Servers sein.
- Lassen Sie die Zeile `ssh_endpoint` auskommentiert; getrennte SSH-Adressen liegen außerhalb des qualifizierten Umfangs.

#### Was Ihre Hosts brauchen

- Fünf Hosts mit Ubuntu 24.04 amd64: ein Management-Host, drei Control Planes, ein Worker.
- Pro Host eine private IPv4-Adresse, die genau einer Netzwerkschnittstelle zugewiesen ist. Nicht innerhalb von `10.244.0.0/16` oder `10.96.0.0/12`; diese Bereiche nutzt Kubernetes selbst.
- Auf jedem Host dasselbe Linux-Konto (standardmäßig `ubuntu`), das den SSH-Schlüssel Ihres Admin Node akzeptiert und `sudo` ohne Passwort ausführen darf.
- Aktive Zeitsynchronisation, kein ausstehender Neustart, und jeder Host erreicht die privaten Adressen der anderen.
- Internetzugang für Pakete und Container-Images.
- TCP-Port 6443 vom Admin Node und von allen Hosts erreichbar, auf der Adresse des Management-Hosts und auf der Adresse des API-Frontends.

#### Das API-Frontend

Die drei Control Planes teilen sich eine Kubernetes-API-Adresse, `api_ip`. Sie stellen sie bereit: einen TCP-Load-Balancer auf einer eigenen privaten IPv4-Adresse, der Port 6443 an Port 6443 der drei Control-Plane-Adressen weiterleitet. Ein Cloud-Load-Balancer oder eine kleine HAProxy-Maschine genügt. Er muss vor Schritt 5 bereitstehen; solange die Control Planes noch nicht laufen, erscheinen seine Backends als nicht verfügbar, das ist erwartet.

#### Dem Admin Node SSH-Zugang geben

Wenn SSH den Fingerprint eines Hosts zum ersten Mal zeigt, vergleichen Sie ihn, bevor Sie `yes` eingeben: Führen Sie auf der Konsole des Hosts (bei Ihrem Anbieter, nicht über das Netzwerk) `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` aus. Beide müssen denselben Wert `SHA256:…` zeigen. Weichen sie ab, geben Sie `no` ein und gehen Sie der Ursache nach.

Legen Sie einen SSH-Schlüssel an, falls Sie noch keinen haben, und autorisieren Sie ihn für `ssh_user` auf allen fünf Hosts. Bei den meisten Cloud-Anbietern hinterlegen Sie den öffentlichen Schlüssel beim Anlegen der Maschine. Sonst kopieren Sie ihn einmal pro Host, mit der Adresse Ihres Hosts statt des Beispiels:

```sh
test -f ~/.ssh/id_ed25519.pub || ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519
cat ~/.ssh/id_ed25519.pub
ssh-copy-id -i ~/.ssh/id_ed25519.pub ubuntu@10.40.0.10
```

#### Hosts prüfen und vorbereiten

```sh
make quickstart
```

`make quickstart` führt `make discover` und danach `make ready` aus:

- `make discover` verbindet sich mit jedem Server und zeigt seinen Fingerprint. Bei einem Server, den Sie noch nicht kontaktiert haben, fragt SSH nach; prüfen Sie ihn wie oben beschrieben. Alle fünf Server müssen als `ubuntu 24.04 amd64` ohne `FAIL` erscheinen.
- `make ready` kann zwei Fragen stellen. `Type prepare first-byoh to approve these entries` listet genau, welche Server Ihren Schlüssel für direkten root-Zugriff erhalten, den die Installation braucht; geben Sie es nur ein, wenn die Liste Ihren Erwartungen entspricht. `Type without-backup to accept this policy` bedeutet, dass ein späterer Abbau, den Sie freigeben, Kubernetes-Daten ohne vorheriges Backup löschen darf; geben Sie es nur ein, wenn Sie das akzeptieren.

Danach prüft es root-SSH, Zeitsynchronisation, ausstehende Neustarts und die Routen zwischen den Servern. Schlägt eine Prüfung fehl, gibt es `FAIL` mit dem Grund aus und ändert nichts weiter; beheben Sie die Ursache und führen Sie `make quickstart` erneut aus. Sie können `make discover` und `make ready` auch einzeln ausführen. Bei Erfolg endet es mit `Wrote out/first-byoh/installation.json and hosts.yaml` und dem `ok init`-Befehl für Schritt 4.

```sh
ls -l "$out"
```

*Quellen: ok-byoh-v1.2.4*

## Kapitel 5: Schritte 4–5 · ok init und ok up (Platzhalter)

**Lernziele:**

- Installationskontext mit ok init anlegen
- Wissen, was nach ok init existiert: ein Kontext, kein Cluster
- Den Plan von ok up prüfen und freigeben
- Das Ergebnis mit ok status prüfen

### 5.1 Schritt 4: Installationskontext mit ok init anlegen

`ok init` liest die beiden in Schritt 3 erzeugten Dateien, prüft die signierte Runtime und speichert alles als Installationskontext `first-byoh` auf Ihrem Admin Node. Ihre Hosts berührt es nicht.

#### Hier beginnen

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Selbst machen

```sh
ok init --context "$cluster" --inventory "$out/hosts.yaml" --file "$out/installation.json"
ok context
```

Erwartet wird `Installation configured for first-byoh. Run ok up to install Kubernetes.` `ok context` muss `first-byoh` als aktiven Kontext zeigen.

#### Was jetzt existiert

- Ein Installationskontext: Ihre geprüften Eingaben, die gebundene Runtime und der Management-Workspace auf dem Admin Node.
- Kein Kubernetes-Cluster. Der Management-Host und die vier Cluster-Hosts sind unverändert. `kubectl` hat noch nichts, womit es sich verbinden könnte.

`ok init` mit denselben Dateien erneut auszuführen ist sicher: Es bestätigt den gespeicherten Kontext. Ändern Sie `hosts.yaml` später, verwenden Sie stattdessen einen neuen Kontextnamen.

> **Merksatz:** Ein gespeicherter Kontext behält seine Runtime-Bindung. Ein späteres CLI-Upgrade verschiebt einen bestehenden Kontext nicht auf eine andere Runtime.

*Quellen: ok-byoh-v1.2.4*

### 5.2 Schritt 5: Cluster mit ok up aufbauen

`ok up` macht aus dem Kontext laufende Cluster: zuerst den Management-Cluster auf dem Management-Host, dann Ihren hochverfügbaren Workload-Cluster auf den drei Control Planes und dem Worker. Es zeigt den vollständigen Plan einmal und braucht eine Freigabe.

#### Hier beginnen

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Selbst machen

```sh
ok context
ok up
```

`ok context` muss `first-byoh` zeigen. `ok up` gibt dann den Installationsplan aus: Runtime, Management-Host, API-Adresse und die Hosts, die es verändern wird. Prüfen Sie, dass es Ihre Hosts sind, und geben Sie dann `ok` zur Freigabe ein. Der Plan umfasst alles bis zum geschützten Workload; ändert sich der Plan während des Laufs, hält `ok up` an, statt weiterzumachen.

Das dauert eine Weile. Lassen Sie das Terminal offen, bis es endet. Hält es mit einer `STOP`-Meldung an, ist nichts Unsicheres passiert; lesen Sie die Meldung und sehen Sie im Recovery-Kapitel am Ende des Kurses nach.

#### Ergebnis prüfen

```sh
ok status --cluster "$cluster"
ok status --cluster management
```

Beide müssen eine gesunde Installation melden, mit Ihrem Workload-Cluster unter Guard-Schutz. Ein späteres erneutes `ok up` prüft nur die fertige Installation.

> **Merksatz:** Mit `--verbose` erhalten Sie mehr Details, mit `--json` maschinenlesbare Ereignisse.

*Quellen: ok-byoh-v1.2.4*

## Kapitel 6: Schritt 6 · Cluster prüfen und darauf zugreifen (Platzhalter)

**Lernziele:**

- Eine Kubeconfig exportieren
- API-Zustand und Nodes prüfen
- Die Zugangsdaten privat halten

### 6.1 Schritt 6: Cluster prüfen und darauf zugreifen

Exportieren Sie eine Kubeconfig für Ihren Workload-Cluster und weisen Sie nach, dass er funktioniert.

#### Hier beginnen

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Selbst machen

```sh
ok kubeconfig --cluster "$cluster" --output "$out/workload.kubeconfig"
export KUBECONFIG="$PWD/$out/workload.kubeconfig"
kubectl get --raw=/readyz
kubectl get nodes -o wide
```

Erwartet werden `ok` von `/readyz` und vier Nodes im Zustand `Ready` mit v1.36.6: drei Control Planes und ein Worker, mit den internen IPs aus Ihrer `hosts.yaml`. `ok status --cluster "$cluster"` muss Guard-Schutz zeigen.

Die Kubeconfig gewährt Administratorzugriff: Halten Sie sie privat. `ok kubeconfig` überschreibt nie eine Datei; für einen erneuten Export wählen Sie einen neuen Dateinamen. In einem neuen Terminal führen Sie den Startblock und die Zeile `export KUBECONFIG=…` erneut aus.

*Quellen: ok-byoh-v1.2.4*

## Kapitel 7: Schritt 7 · Upgrade (Platzhalter)

**Lernziele:**

- Ein geschütztes Upgrade vorbereiten
- ok upgrade run ausführen und das Ergebnis prüfen
- Die Grenzen des qualifizierten Upgrades kennen

### 7.1 Schritt 7: Geschütztes Kubernetes-Upgrade

`ok upgrade run` führt ein geschütztes In-place-Kubernetes-Upgrade von v1.36.6 auf v1.36.7 aus. Es prüft die Bereitschaft, aktualisiert Host für Host, verifiziert das Ergebnis und schließt seine temporären Berechtigungen in einem freigegebenen Lauf.

#### Hier beginnen

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
export KUBECONFIG="$PWD/$out/workload.kubeconfig"
```

#### Optional: Persistenzprüfung

Legen Sie einen Test-Namespace mit einem kleinen Workload aus `upgrade-check.yaml` an und zeichnen Sie vor dem Upgrade einen Marker auf.

```sh
ns=ok-upgrade-check
kubectl create namespace "$ns"
kubectl apply -f upgrade-check.yaml
kubectl -n "$ns" rollout status deployment/upgrade-check --timeout=120s
kubectl -n "$ns" exec deployment/upgrade-check -- sh -ec 'set -C; cat /proc/sys/kernel/random/uuid > /data/marker; sync'
kubectl -n "$ns" exec deployment/upgrade-check -- sha256sum /data/marker > pre-upgrade.sha256
```

#### Selbst machen

Bestätigen Sie Backups, ein gesundes Quorum, Disruption Budgets und ein Wartungsfenster. Prüfen Sie den geschützten Plan.

```sh
ok upgrade run --cluster "$cluster" --kubernetes-version v1.36.7
ok status --cluster "$cluster"
kubectl get --raw=/readyz
kubectl get nodes -o wide
```

Verlangen Sie vier Nodes im Zustand `Ready` mit v1.36.7, verifizierten Schutz, geschlossene Freigaben und intakte Anwendungsdaten. Haben Sie den Test-Workload angelegt, verlangen Sie `/data/marker: OK`:

```sh
kubectl -n "$ns" exec -i deployment/upgrade-check -- sha256sum -c - < pre-upgrade.sha256
```

> **Merksatz:** Mit nur einem Worker kann es während des Upgrades zu Anwendungsausfällen kommen. Durchgehende API-Verfügbarkeit ist nicht qualifiziert.

*Quellen: ok-byoh-v1.2.4*

## Kapitel 8: Schritt 8 · Abbau (Platzhalter)

**Lernziele:**

- Den Workload-Cluster abbauen
- Einen leeren Management-Cluster nur gezielt entfernen
- Wissen, was ein Abbau löscht

### 8.1 Schritt 8: Abbau nur, wenn beabsichtigt

**Warnung:** Der Abbau löscht Workload-Daten, einschließlich lokaler Volumes. Prüfen Sie zuerst Backups und Umfang.

#### Hier beginnen

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Selbst machen

```sh
ok context
ok down --cluster "$cluster"
```

#### Management-Cluster

Nur nach verifiziertem Aufräumen und einer separaten Freigabe, einen ausschließlich eigenen, leeren Management-Cluster zu entfernen:

```sh
ok status --cluster management
ok down --cluster management
```

*Quellen: ok-byoh-v1.2.4*

## Kapitel 9: Recovery (außerhalb des qualifizierten Umfangs) (Platzhalter)

**Lernziele:**

- STOP-Meldungen lesen und richtig reagieren
- Eine unterbrochene Operation fortsetzen
- Wissen, dass Recovery nicht qualifiziert ist

### 9.1 Recovery: wenn etwas anhält

OpenKubes hält an, wenn es einen Schritt nicht als sicher nachweisen kann. Ein STOP ist kein Absturz.

#### Hier beginnen

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Selbst machen

- Anhalten und das private Log aufbewahren. Keine Workspace-Dateien löschen.
- Die Meldung lesen und die Ursache beheben.
- `ok status --cluster "$cluster"`
- Für eine unterbrochene Lebenszyklus-Operation: `ok recover --cluster "$cluster"`

> **Reife: Implementiert:** Diese Lektion liegt außerhalb des qualifizierten HA-Quickstart-Umfangs. `ok recover` gehört zur v1.2.4-CLI, wurde aber nicht qualifiziert. Geschütztes Aufräumen kann einen verifizierten, unterbrochenen Abbau nach Freigabe fortsetzen. Ein allgemeines Rollback gibt es nicht.

*Quellen: ok-byoh-v1.2.4*

## Kapitel 10: OpenKubes Console (optional, lokal) (Platzhalter)

**Lernziele:**

- Die OpenKubes Console v1.2.5 lokal mit einem Befehl installieren
- Die Console öffnen und den ersten Super Admin anlegen
- Die Console mit normalem Helm installieren und wieder entfernen

### 10.1 Optional: Die OpenKubes Console lokal ausprobieren

Die OpenKubes Console ist die Weboberfläche von OpenKubes. Diese optionale Seite installiert die veröffentlichte **OpenKubes Console v1.2.5** auf Ihrem eigenen Rechner in einem lokalen kind-Cluster, damit Sie sie ohne Server ansehen können. Sie ist unabhängig vom BYOH-Quickstart: Sie braucht Ihre Hosts nicht und verändert Ihren BYOH-Cluster nicht.

#### Was Sie brauchen

- Einen Mac- oder Linux-Rechner mit einem normalen Benutzerkonto und etwa 4 GB freiem Arbeitsspeicher.
- Docker (Docker Desktop auf dem Mac, Docker Engine unter Linux), gestartet.
- `kind`, `helm` und `kubectl`. Mit Homebrew auf dem Mac oder unter Linux:

```sh
brew install kind helm kubectl
```

#### Die Console mit einem Befehl installieren

```sh
curl -fsSL https://get.openkubes.ai/ok-console | sh
```

Das Skript legt den kind-Cluster `ok-console` mit einer eigenen kubeconfig `~/.kube/ok-console` an (Ihre anderen Cluster und Ihr aktueller kubectl-Kontext bleiben unberührt) und installiert das offizielle, signierte Helm-Chart (dasselbe Chart wie unten in „Mit Helm installieren“).

Fehlt etwas, stoppt das Skript mit einer Meldung, die sagt, was zu tun ist. Ihre Shell bleibt offen.

Lieber zuerst das Skript lesen? Herunterladen, lesen, dann ausführen:

```sh
curl -fsSLo ok-console.sh https://get.openkubes.ai/ok-console
less ok-console.sh
sh ok-console.sh
```

#### Die Console öffnen

Lassen Sie dies in einem eigenen Terminal laufen:

```sh
kubectl --kubeconfig ~/.kube/ok-console -n openkubes port-forward svc/ok-console-console 8443:8787
```

Öffnen Sie https://localhost:8443 und bestätigen Sie die einmalige Browserwarnung für das vom Chart erzeugte Zertifikat.

#### Den ersten Super Admin anlegen

Holen Sie einen einmaligen Setup-Code (15 Minuten gültig):

```sh
kubectl --kubeconfig ~/.kube/ok-console -n openkubes exec deploy/ok-console-console -- /nodejs/bin/node bff/cli/setupCode.mjs
```

Geben Sie den Code in der Console zusammen mit einem selbst gewählten Benutzernamen und Passwort ein (Passwort: mindestens 15 Zeichen). Melden Sie sich dann an und folgen Sie den Hinweisen der Console.

#### Die lokale Console entfernen

```sh
kind delete cluster --name ok-console
```

Das löscht die lokale Console einschließlich ihrer Daten.

#### Mit Helm in einem bestehenden Cluster installieren

Sie haben bereits einen Kubernetes-Cluster mit einer Standard-StorageClass? Dann installieren Sie die Console dort mit einer normalen Helm-Installation. Sie nutzt Ihren aktuellen kubectl-Kontext:

```sh
helm install ok-console oci://ghcr.io/openkubes/charts/ok-console --version 1.2.5 --namespace openkubes --create-namespace --wait --timeout 10m
```

Öffnen Sie danach die Console und legen Sie den ersten Super Admin wie oben an, mit denselben Befehlen ohne `--kubeconfig ~/.kube/ok-console`. Entfernen Sie sie wieder mit `helm uninstall ok-console --namespace openkubes`. Das Datenbank-Volume und die erzeugten Secrets bleiben dabei bewusst erhalten, damit eine spätere Installation die Daten behält. Um auch die Daten zu löschen, führen Sie danach `kubectl delete namespace openkubes` aus, aber nur, wenn in diesem Namespace sonst nichts läuft.

> **Reife: Implementiert:** OpenKubes Console v1.2.5 ist ein signiertes Release. Der One-Line-Installer, der die normale Helm-Installation des offiziellen Charts ausführt, wurde auf frischen kind-Clustern getestet. Das lokale kind-Setup dient zum Ausprobieren der Console. Es ist nicht Teil des qualifizierten BYOH-HA-Quickstarts.

*Quellen: ok-console-v1.2.5*

## Karteikarten

- **c01** (Kap. 0) Wie lautet die Produktvision von OpenKubes? → Any Infrastructure. One Command. Sovereign Kubernetes. Protected by Design.
- **c02** (Kap. 0) Welche zwei Infrastrukturmodelle kennt OpenKubes derzeit? → Bring Your Own Host (BYOH) und Talos/KubeVirt Same-Plane.
- **c03** (Kap. 0) Wer legt bei BYOH die Hosts an? → Nicht OpenKubes. Die Hosts existieren bereits bzw. werden in einem eigenen Infrastrukturschritt angelegt.
- **c04** (Kap. 0) Wie wird der BYOH-Lebenszyklus heute bedient? → Über die ok-CLI v1.2.4 (ok init → ok up) mit OKLab als Engine. Die Make-Schnittstelle von OKLab bleibt darunter verfügbar.
- **c05** (Kap. 0) Welche zwei Schritte sind dem Administrator vorbehalten? → commission (Reservierungsautorität anlegen) und authorize (Workload-Bindung versiegeln).
- **c06** (Kap. 0) Die vier Reifegrade im Trainer? → Qualifiziert, Implementiert, Experimentell, Geplant.
- **c07** (Kap. 0) Woran werden praktische Labs gebunden? → Nur an qualifizierte OpenKubes-Releases.
- **c08** (Kap. 0) Was bedeutet „Fail closed“? → Ein fehlgeschlagener Preflight hält an, bevor sich etwas ändert (STOP). Eine unterbrochene Operation behält ihren Checkpoint und wird nur über die erfasste Phase fortgesetzt oder abgeglichen; ein universelles Rollback gibt es nicht.
- **c09** (Kap. 0) Ist eine STOP-Meldung, die eine unsichere Änderung verhindert, ein Fehler? → Nein. Sie ist ein korrektes Ergebnis für den Operator.
- **c10** (Kap. 0) Was bedeutet „Simple outside. Secure inside.“? → Einfache Bedienung nach außen; interne Details wie Gateway- oder Direktverbindung sind keine Operator-Begriffe.
- **c11** (Kap. 0) Wie wird bei ok up der Management-Cluster gewählt? → Immer ausdrücklich, nie aus dem gerade aktiven Kube-Kontext.
- **c12** (Kap. 1) Wofür ist der Management-Cluster im BYOH-Modell verantwortlich? → Für den Lebenszyklus der Workload-Cluster.
- **c13** (Kap. 1) Worauf läuft der Management-Cluster? → Als kind-Cluster auf einem dedizierten Management-Host.
- **c14** (Kap. 1) Welche Komponenten richtet der Management-Bootstrap ein? → Cluster API mit BYOH-Provider, Guard mit leerem Register, Kubernetes-API-Audit (standardmäßig hostlokal; externer Collector optional).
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
- **c31** (Kap. 1) Wie steht es um den Universal Installer? → Qualifiziert im Umfang des OpenKubes BYOH v1.2.4 HA Quickstart: ok installer verify prüft die signierte Runtime per Digest gegen den Vertrauensanker der CLI. Apple-Notarisierung ausstehend.
- **c32** (Kap. 1) Was bedeutet Infrastructure Decoupling? → Infrastruktur und Kubernetes-Lebenszyklus sind getrennt; BYOH setzt existierende Hosts voraus.
- **c33** (Kap. 1) Was gehört zu einer vollständigen Stilllegung? → Kubernetes mit Nachweis stillgelegt (Workload-Abbau, bei Bedarf danach Management-Abbau). Die Infrastruktur entfernt ihr Betreiber in einem eigenen Schritt – oder die bereinigten Hosts werden wiederverwendet.
- **c34** (Kap. 1) Reihenfolge im Workload-Teil? → init → bootstrap → reserve → enroll → provision → register-guard → protect → lifecycle-status.
- **c35** (Kap. 1) Was macht make destroy – und was nicht? → Das hängt vom Workspace ab. Workload-Workspace: Abbau und Abmeldung des Workloads; Management, Nachbarn und Infrastruktur bleiben. Management-Workspace: Abbau des Managements, nur wenn es leer ist; der Host bleibt.
- **c36** (Kap. 1) Warum sind Arbeitsplatz- und Host-Architektur getrennte Fragen? → Die CLI läuft z. B. auf ARM64-Macs, während AMD64 die unterstützte BYOH-Host-Architektur ist (ARM64-Hosts sind nicht qualifiziert).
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

**q28** (Kap. 0) OpenKubes BYOH v1.2.4 ist qualifiziert. Warum bietet der Trainer trotzdem keine gehosteten Live-Labs an?

- (a) Weil die Qualifizierung nicht gültig ist
- (b) Weil Sie den qualifizierten Quickstart auf Ihren eigenen Hosts ausführen; gehostete Lab-Umgebungen sind zurückgestellt
- (c) Weil Multipass nicht auf Macs läuft
- (d) Weil der Quickstart keine Hosts braucht

Antwort: (b). Der Trainer folgt der Produktreife. Der qualifizierte Quickstart läuft auf Ihren eigenen fünf Hosts; gehostete Sandboxen (Lab-Stufe D) sind zurückgestellt.

**q29** (Kap. 1) Welche Aussage über den Universal Installer trifft heute zu?

- (a) Er ist nur geplant
- (b) Er wird mit OpenKubes BYOH v1.2.4 ausgeliefert, und ok installer verify prüft die signierte Runtime per Digest
- (c) Er ersetzt OKLab vollständig
- (d) Er braucht keine Prüfung

Antwort: (b). Qualifiziert im Umfang des v1.2.4 HA Quickstart. Die Apple-Notarisierung steht noch aus.

**q30** (Kap. 0) Was umfasst die Qualifizierung von OpenKubes BYOH v1.2.4?

- (a) Jede Plattform und Topologie, mit unterbrechungsfreien Upgrades
- (b) Den dokumentierten HA-Quickstart-Lebenszyklus, vom Download bis zum Abbau, auf den genannten Hosts und Plattformen
- (c) Nur die Recovery-Lektion
- (d) Nichts; sie ist geplant

Antwort: (b). Die Qualifizierung beschränkt sich auf den dokumentierten Lebenszyklus. Recovery, durchgehende API-Verfügbarkeit während Upgrades und andere Plattformen oder Topologien liegen außerhalb.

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

## Aktionen

- **OKLab (Make)** – Implementiert, Schnittstellen-Referenz: ok-lab-Commit a651bf3 (kein qualifiziertes Release). Historische Engine-Schnittstelle von OKLab, getrennt dokumentiert und nicht qualifiziert. Befehle geprüft gegen ok-lab-Commit a651bf3.
- **ok-CLI (BYOH)** – Qualifiziert, v1.2.4. Veröffentlichte ok-CLI v1.2.4, die qualifizierte Bedienschnittstelle im dokumentierten Umfang des HA Quickstarts. ok recover liegt außerhalb dieses Umfangs.

### Management-Workspace anlegen (mgmt-init)

Phase: management · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make init WORKSPACE=~/openkubes/mgmt`; ok-cli: `ok init (ein Assistent; speichert den Installationskontext und bereitet den Management-Workspace vor)`

Voraussetzungen:
- Geprüfte ok-CLI und ihre signierte Runtime
- Vorbereitetes Inventar und Installationsdatei

Ergebnis:
- Gespeicherter Installationskontext mit den geprüften Eingaben und seiner Runtime-Bindung

Invarianten:
- Nichts wird geschrieben, wenn der Workspace nicht vertrauenswürdig ist
- Fremde Dateien im Workspace werden nicht überschrieben

Prüfvertrag:
- Erneutes ok init zeigt die gespeicherten Antworten zur Prüfung oder setzt mit der bestätigten Konfiguration fort

*Quellen: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Management-Cluster aufbauen (mgmt-bootstrap)

Phase: management · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make bootstrap`; ok-cli: `ok up (ein geprüfter Plan für Management und Workload)`

Voraussetzungen:
- Installationskontext ausgewählt (ok context)
- Management-Host erreichbar, Host-Schlüssel aus den geprüften Eingaben gepinnt

Ergebnis:
- kind-Cluster mit Cluster API und BYOH-Provider
- Guard mit leerem Register
- Kubernetes-API-Audit, standardmäßig auf den auditierten Hosts aufbewahrt; ein externer Collector ist optional
- Abgeschlossener Management-Nachweis (Receipt)

Invarianten:
- Kein Schreibzugriff auf den Host vor passendem Host-Key-Pin
- Ein geprüfter Plan und eine Freigabe decken Management und Workload ab; eine wesentliche Änderung stoppt die Operation
- Guard-Objekte werden nur mit selbst angelegter UID fortgesetzt, nie übernommen

Prüfvertrag:
- Status zeigt Management-Identität, Provider, Guard, Register und Audit-Abdeckung

*Quellen: ok-lab-a651bf3, ok241-plan, ok241-wp2, ok241-wp3, ok241-wp4, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Management-Status prüfen (mgmt-status)

Phase: management · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make status`; ok-cli: `ok status`

Voraussetzungen:
- Management-Cluster aufgebaut

Ergebnis:
- Lesender Überblick über Identität, Provider, Guard, Register und Audit

Invarianten:
- Ändert nichts

Prüfvertrag:
- Keine Abweichung zwischen Nachweis und Live-Zustand

*Quellen: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Management abbauen (mgmt-destroy)

Phase: management · Rolle: Operator (Management) · Reife: Qualifiziert

Befehle: make-oklab: `make destroy`; ok-cli: `ok down --cluster management (erst wenn kein Workload mehr existiert)`

Voraussetzungen:
- Ausführung im eigenständigen Management-Workspace, mit SSH-Zugang zum Management-Host
- Alle Workloads vorher abgebaut: keine Cluster, Maschinen, Enrollments, offenen BYOH-Zertifikatsanfragen oder Bootstrap-Credentials, Guard-Registrierungen, Reservierungen oder fremden Workloads im Management (live geprüft)
- Lifecycle-Sperre frei; Live-Identität des Managements entspricht dem abgeschlossenen Bootstrap
- Eigene Freigabe des geprüften Abbauplans für den exklusiv genutzten, leeren Management-Cluster

Ergebnis:
- Eigene Kind-Laufzeit, ihre anonymen Volumes und der Management-API-Listener entfernt
- Nachweise auf dem Host und im Workspace archiviert (teardown/<UID>)
- Später kann ein neuer Management-Cluster aufgebaut werden (neue UID, neue Inbetriebnahme, neue Workload-Workspaces)

Invarianten:
- Eine Sperre blockiert während des Abbaus neue Lifecycle-Operationen
- Host, Netzwerk, benannte Volumes, Images, Systempakete und SSH bleiben
- Solange ein Abbau offen ist, laufen nur Abbau und Status; ein erneuter Abbau gleicht denselben Checkpoint ab und entfernt nie doppelt
- Geänderte Eingaben oder Quellen führen zu STOP
- Ausführen kann, wer Zugang zu Management-Workspace und -Host hat: Die Trennung vom täglichen Betrieb ist eine organisatorische Regel, keine technische Prüfung

Prüfvertrag:
- MANAGEMENT DESTROYED
- Ursprünglicher Container, Kind-Cluster und API-Listener nachweislich entfernt

*Quellen: ok-lab-a651bf3, po-2026-12-12-content-review, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Reservierungsautorität anlegen (commission)

Phase: administrator · Rolle: Administrator · Reife: Qualifiziert

Befehle: make-oklab: `make commission`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Management-Cluster bereit
- Reservierungsautorität aus dem geprüften Inventar im Plan von ok up

Ergebnis:
- Unveränderlicher Katalog der Hosts und Endpunkte

Invarianten:
- Einmalig; wird nicht neu angelegt
- Pfad muss innerhalb des Management-Workspace liegen
- Die Administrator-Freigabe ist Teil des geprüften Plans von ok up, in dem der Operator beide Rollen ausübt

Prüfvertrag:
- Digest stimmt mit dem freigegebenen Wert überein

*Quellen: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Workload autorisieren (authorize)

Phase: administrator · Rolle: Administrator · Reife: Qualifiziert

Befehle: make-oklab: `make authorize WORKLOAD=<workspace>`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Reservierungsautorität angelegt
- Workload-Workspace mit Inventar und Absicht

Ergebnis:
- Versiegelte Administrator-Bindung für genau diesen Workload
- Administrator-Digest für den Workload erfasst

Invarianten:
- Bindet Inventar- und Absichts-Hashes
- Die Administrator-Freigabe ist Teil des geprüften Plans von ok up, in dem der Operator beide Rollen ausübt

Prüfvertrag:
- Der erfasste Administrator-Digest des Workloads passt zur Bindung

*Quellen: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Workload-Workspace anlegen (wl-init)

Phase: workload · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make init WORKSPACE=~/openkubes/cluster-a MANAGEMENT=~/openkubes/mgmt`; ok-cli: `ok up (bereitet den Workload-Workspace nach dem Management-Bootstrap vor, im geprüften Plan)`

Voraussetzungen:
- Management-Bootstrap mit Ready-Nachweis abgeschlossen; mit der ok-CLI geschieht das zuvor im selben Lauf von ok up, und ok init setzt ihn nicht voraus

Ergebnis:
- Workload-Workspace mit Pins aus dem Management-Nachweis

Invarianten:
- Pins kommen nur aus dem Nachweis, nicht aus der Umgebung
- Abweichende Pins führen zu STOP statt zu stiller Aktualisierung

Prüfvertrag:
- Live-Identität des Management-Clusters entspricht den Pins

*Quellen: ok-lab-a651bf3, ok241-plan, ok241-wp1, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Workload-Bereich vorbereiten (wl-bootstrap)

Phase: workload · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make bootstrap`; ok-cli: `ok up (ein geprüfter Plan für Management und Workload)`

Voraussetzungen:
- Workload-Workspace, gebunden an den abgeschlossenen Management-Nachweis
- Workload vom Management aus autorisiert; Administrator-Digest erfasst
- Management bereits gehärtet (globale BYOH-RBAC) und Guard bereit
- Workload-Namespace neu oder leer (keine Cluster, keine Host-Enrollments); Lifecycle-Sperre frei, wenn der Namespace angelegt wird

Ergebnis:
- Namespace für den Workload und seine eingeschränkten BYOH-Rechte für die Inventar-Hosts
- Bootstrap-Nachweis mit dem verifizierten Workload-Bereich

Invarianten:
- Namespace und eingeschränkte Rechte werden im geprüften Plan von ok up freigegeben
- Geänderter Bereich oder geänderte Management-Identität führen zu STOP
- Der Namespace wird einmalig angelegt, über den Administrator-Anfrageweg unter der Lifecycle-Sperre
- Eingaben ausschließlich aus Workspace-Dateien

Prüfvertrag:
- Erneutes Ausführen auf einem fertigen Bereich meldet BOOTSTRAP PASS und ändert nichts
- Vor der Reservierung erforderlich

*Quellen: ok-lab-a651bf3, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Reservieren (reserve)

Phase: workload · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make reserve`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Workload-Workspace
- Workload-Bereich vorbereitet
- Reservierungs- und Administrator-Digest für den Workload erfasst

Ergebnis:
- Reservierte Hosts und Endpunkte

Invarianten:
- Nur Einträge aus dem unveränderlichen Katalog
- Freigabe an Digest gebunden

Prüfvertrag:
- Reservierung passt zum Katalog und zur Bindung

*Quellen: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Hosts aufnehmen (enroll)

Phase: workload · Rolle: Operator · Reife: Qualifiziert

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

*Quellen: ok-lab-a651bf3, ok241-plan, ok241-wp3, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Provisionieren (provision)

Phase: workload · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make provision`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Hosts aufgenommen

Ergebnis:
- Workload-Cluster über ClusterClass
- API-Audit des Workloads standardmäßig auf den auditierten Hosts; nur bei konfiguriertem externem Collector dort angebunden

Invarianten:
- Eingaben ausschließlich aus Workspace-Dateien

Prüfvertrag:
- Cluster erreichbar, Control Plane bereit

*Quellen: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Bei Guard registrieren (register-guard)

Phase: workload · Rolle: Operator · Reife: Qualifiziert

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

*Quellen: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Schützen (protect)

Phase: workload · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make protect`; ok-cli: `Teil von ok up (im geprüften Plan)` (keine verifizierte Zuordnung)

Voraussetzungen:
- Bei Guard registriert

Ergebnis:
- UID-gebundene Schutzmarkierung

Invarianten:
- Schutz ist erst gültig, wenn eine Verweigerung durch Guard nachgewiesen ist

Prüfvertrag:
- Nachgewiesene Guard-Verweigerung

*Quellen: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Lifecycle-Status prüfen (lifecycle-status)

Phase: workload · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make lifecycle-status`; ok-cli: `ok status --cluster <name>`

Voraussetzungen:
- Workload-Workspace

Ergebnis:
- Lesender Überblick über den Lebenszyklus

Invarianten:
- Ändert nichts

Prüfvertrag:
- Erwarteter Schritt ist abgeschlossen

*Quellen: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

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

Phase: day2 · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make upgrade`; ok-cli: `ok upgrade run --cluster <name> --kubernetes-version vX.Y.Z (ein freigegebener Ablauf mit eigenen Bereitschaftsprüfungen)`

Voraussetzungen:
- Backups, gesundes Quorum, Disruption Budgets und ein Wartungsfenster sind bestätigt
- Der geschützte Upgrade-Plan wird vor seiner einzigen Freigabe geprüft

Ergebnis:
- ok-CLI v1.2.4 (qualifizierter HA Quickstart): ok upgrade run prüft die Bereitschaft, bereitet vor, aktualisiert Host für Host von v1.36.6 auf v1.36.7, verifiziert und schließt temporäre Grants in einem freigegebenen Ablauf; ein separates ok upgrade check ist nicht erforderlich
- Nicht unterbrechungsfrei; mit nur einem Worker kann es zu Anwendungsausfällen kommen, und durchgehende API-Verfügbarkeit ist nicht qualifiziert
- Ältere Workloads ohne direkte API-Prüfung, einschließlich der OKLab-Schnittstellen-Referenz a651bf3: STOP ohne Änderung (GA-Blocker B-1)

Invarianten:
- Fail closed, wo B-1 gilt, bis der Blocker gelöst ist
- Prüf- und Statusbefehle bleiben lesend verfügbar

Prüfvertrag:
- ok-CLI: vier Ready-Nodes mit v1.36.7, geprüfter Schutz, geschlossene Grants und intakte Anwendungsdaten
- Wo B-1 gilt: „nothing was changed“ in der STOP-Meldung

*Quellen: ga-blocker-b1, ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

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

Phase: day2 · Rolle: Operator · Reife: Qualifiziert

Befehle: make-oklab: `make destroy`; ok-cli: `ok down --cluster <name>`

Voraussetzungen:
- Ziel-Workload ausgewählt (ok context)
- Eine Freigabe des geprüften Abbauplans, einschließlich Datenverlust-Warnung und erfasster Backup-Richtlinie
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
- Bei Unterbrechung bleiben Sperre und Checkpoints erhalten; Recovery liegt außerhalb des qualifizierten Umfangs. Ein universelles Rollback gibt es nicht

Prüfvertrag:
- DESTROYED: <lab>
- Workload nicht mehr bei Guard registriert; erfasste Reservierungen freigegeben

*Quellen: ok-lab-a651bf3, ok241-plan, po-2026-12-12-content-review, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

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
| CLI | ok up für Talos/KubeVirt Same-Plane | Qualifiziert | Qualifiziert im Community Release v1.0.1 auf einem bereits vorbereiteten Management-Cluster (macOS ARM64, macOS AMD64, Linux AMD64); ein vollständiger Lebenszyklus abgenommen. Multi-Cluster-Lebenszyklus nicht qualifiziert; nicht für Produktion zertifiziert; Artefakte nicht signiert, notarisiert oder attestiert |
| BYOH | Lebenszyklus über OKLab (Make) | Implementiert | Operator UX Contract; historische Schnittstellen-Referenz ok-lab a651bf3; nicht qualifiziert. Der qualifizierte BYOH-Weg ist die ok-CLI v1.2.4 |
| BYOH | Eigenständiger Management-Bootstrap | Qualifiziert | Qualifiziert im BYOH v1.2.4 HA Quickstart: eigener Management-Host |
| BYOH | Reservieren, Aufnehmen, Provisionieren, Guard, Schutz | Qualifiziert | Qualifiziert im BYOH v1.2.4 HA Quickstart (ok up): drei Control Planes und ein Worker |
| BYOH | Anbieterneutrale Host-Vorbereitung | Qualifiziert | Qualifiziert im BYOH v1.2.4 HA Quickstart (make discover, make ready) auf fünf Hosts mit Ubuntu 24.04 |
| BYOH | Scale-out | Experimentell | Nach Scale-out stoppen weitere Operationen bewusst (GA-Blocker S-1, Lösung geplant) |
| BYOH | Workload Upgrade | Qualifiziert | Qualifiziert im BYOH v1.2.4 HA Quickstart: geschütztes In-place-Upgrade von v1.36.6 auf v1.36.7. Nicht unterbrechungsfrei: Mit nur einem Worker kann es zu Anwendungsausfällen kommen; durchgehende API-Verfügbarkeit ist nicht qualifiziert. Ältere Workloads ohne direkte API-Prüfung stoppen weiterhin (GA-Blocker B-1) |
| BYOH | Scale-in | Geplant | Nach GA |
| BYOH | Rückbau und Neuaufbau des Management-Clusters | Implementiert | Neuaufbau nach dem Abbau (make destroy im Management-Workspace, danach make bootstrap) mit Tests implementiert; nicht qualifiziert; formaler Abschluss von IG-14 nicht bestätigt. Der Abbau mit ok down --cluster management ist Teil des qualifizierten v1.2.4 Quickstarts |
| BYOH | Mehrere Workloads an einem Management-Cluster | Experimentell | Mehrere Workloads an einem Management-Cluster; der Multi-Cluster-Lifecycle insgesamt bleibt experimentell |
| BYOH | Koordinierter Workload-Abbau | Implementiert | Eine Lifecycle-Sperre; Nachbar-Workloads nachweislich unverändert; mit Tests implementiert, nicht qualifiziert |
| BYOH | HA-Topologie 3+2 | Geplant | Im ersten Lauf blockiert |
| BYOH | ARM64-Hosts | Geplant | AMD64 ist die unterstützte Host-Architektur; ARM64 ist für den vollständigen Lifecycle nicht qualifiziert; die inkompatible Komponente ist noch zu bestimmen |
| CLI | OpenKubes CLI für BYOH (ok init / up / status / kubeconfig / recover / upgrade / down) | Qualifiziert | Die OpenKubes CLI v1.2.4 ist veröffentlicht und im qualifizierten Umfang des BYOH v1.2.4 HA Quickstarts produktionsreif: ok init, ok up, ok status, ok kubeconfig, ok upgrade, ok down. ok recover liegt außerhalb des qualifizierten Umfangs |
| CLI | Universal Installer (signiertes OCI-Release) | Qualifiziert | Qualifiziert im BYOH v1.2.4 HA Quickstart: ok installer verify prüft die signierte Runtime per Digest. Apple-Notarisierung ausstehend |
| Betrieb | Audit mit Collector außerhalb des Hosts | Implementiert | Für GA verpflichtend |
| Betrieb | Clean-State-Abnahme inkl. Infrastruktur | Geplant | Verpflichtendes Abnahmekriterium; unterstützter Rückbau ohne Ad-hoc-Änderungen ist Ziel |

## Lab-Stufen

- **A Browser** (In dieser Version enthalten): Lernen und Simulation ohne Infrastruktur: Lernskripte, Karten, Quiz, Szenarien, Aktionskatalog.
- **B Lokale Infrastruktur** (Nicht enthalten): Eigene VMs auf dem Rechner. Für den vollständigen BYOH-Lebenszyklus nur auf AMD64-Rechnern (die unterstützte Host-Architektur); ARM64 ist nicht qualifiziert.
- **C Cloud oder eigene Infrastruktur** (Nicht enthalten): Echte Hosts, z. B. bei Scaleway oder Hetzner. Erst nach Qualifizierung, gebunden an ein qualifiziertes Release.
- **D Gehostete Sandbox** (Zurückgestellt): Isolierte, zeitlich begrenzte Trainingsumgebung pro Lernendem. Zurückgestellt; Start später mit manuell bereitgestellten Labs.

## Quellen

- **ga-blocker-b1** – Workload upgrade limit in the reviewed Make interface (B-1) (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#lifecycle-commands, 2026-12-12)
- **ga-blocker-s1** – Scale-out follow-up limit in the reviewed Make interface (S-1) (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#lifecycle-commands, 2026-12-12)
- **ok-byoh-v1.2.4** – OpenKubes BYOH v1.2.4 (release and qualified HA Quickstart) (https://github.com/openkubes/ok-cluster/releases/tag/v1.2.4, 2026-12-27)
- **ok-cli-v1.0.1** – OpenKubes v1.0.1, First Community Release (Talos/KubeVirt Same-Plane CLI) (https://github.com/openkubes/ok-cluster/releases/tag/v1.0.1, 2026-11-15)
- **ok-cli-v1.2.0** – OpenKubes v1.2.0 (OK CLI release notes, BYOH quickstart and installation guide) (openkubes/ok-cluster tag v1.2.0 = commit 595c21d44c33ab36cc65107601cd12471ef3fae6: GitHub release notes, docs/byoh-quickstart.md, docs/byoh-installation.md, cmd/ok, 2026-12-20)
- **ok-console-v1.2.5** – OpenKubes Console v1.2.5 (signed release) and the get.openkubes.ai/ok-console installer (https://github.com/openkubes/ok-console/releases/tag/console-v1.2.5, 2026-12-28)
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
- **po-2026-12-27-byoh-v1.2.4** – Product Owner decision: BYOH v1.2.4 HA Quickstart qualified for its documented lifecycle scope (openkubes/ok-academy PR, 2026-12-27)
- **po-2026-12-27-cli-v1.2.4** – Product Owner decision: OpenKubes CLI v1.2.4 released and production-ready within its qualified scope (openkubes/ok-academy follow-up to PR, 2026-12-27)
- **po-academy-2026-12-12** – OpenKubes Academy curriculum migration and public preview (https://github.com/openkubes/ok-academy/blob/3b089e94c97787d2bf4a9c3e1334ac4b1a5c6eae/docs/releases/2026-12-12-public-preview.md, 2026-12-12)
- **scaleway-ops-gap** – Infrastructure inventory handoff and operator prerequisites (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md#prerequisites, 2026-12-12)
