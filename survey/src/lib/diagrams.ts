// UML / system-design diagrams for EcoPulse, written in Mermaid.
// Each one is drawn from the code in this repo (server/models, server/routes, infra/terraform).

export type Diagram = { id: string; title: string; kind: string; caption: string; code: string };

export const DIAGRAMS: Diagram[] = [
  {
    id: "usecase-municipal",
    title: "Use cases: municipal collection",
    kind: "Use case diagram",
    caption: "What residents, collection crews and the council can do in the main report → dispatch → collected flow.",
    code: `flowchart LR
  R(["Resident"]):::actor
  C(["Collector<br/>(HYSACAM crew)"]):::actor
  A(["Council admin"]):::actor
  subgraph S["EcoPulse system"]
    direction TB
    U1(["Register profile<br/>(name, phone, zone)"])
    U2(["Report a full bin<br/>(photo + GPS)"])
    U3(["Track report status"])
    U4(["View collection schedule"])
    U5(["Find nearby bins on a map"])
    U6(["Chat with the council"])
    U7(["Apply to become a collector"])
    U8(["View daily route"])
    U9(["Receive assigned reports"])
    U10(["Submit proof photo"])
    U11(["Request leave"])
    U12(["Monitor dashboard and live map"])
    U13(["Assign report to nearest collector"])
    U14(["Approve or reject proof"])
    U15(["Manage bins, collectors, schedules"])
    U16(["Review leave and applications"])
    U17(["Send announcements"])
  end
  R --- U1 & U2 & U3 & U4 & U5 & U6 & U7
  C --- U8 & U9 & U10 & U11 & U6
  A --- U12 & U13 & U14 & U15 & U16 & U17
  classDef actor fill:#0f1b33,color:#fff,stroke:#0f1b33`,
  },
  {
    id: "usecase-operators",
    title: "Use cases: on-demand private operators",
    kind: "Use case diagram",
    caption: "The newer paid, door-to-door pickup flow. Operators run beside HYSACAM and only see their own jobs.",
    code: `flowchart LR
  R(["Resident"]):::actor
  O(["Operator admin<br/>(business owner)"]):::actor
  W(["Operator worker<br/>(collector app)"]):::actor
  A(["Council admin<br/>(super-admin)"]):::actor
  subgraph S["EcoPulse system"]
    direction TB
    P1(["Browse operators in my zone"])
    P2(["Request a pickup<br/>(fee computed by server)"])
    P3(["Track pickup progress"])
    P4(["Cancel a pickup"])
    P5(["Rate a completed pickup"])
    P6(["Register the business"])
    P7(["Set zones, vehicles and pricing"])
    P8(["Accept or decline a request"])
    P9(["Assign a worker"])
    P10(["Go on or off duty"])
    P11(["Advance status:<br/>en route → picked up → completed"])
    P12(["Confirm cash payment"])
    P13(["Approve, reject or suspend operators"])
  end
  R --- P1 & P2 & P3 & P4 & P5
  O --- P6 & P7 & P8 & P9
  W --- P10 & P11 & P12
  A --- P13
  classDef actor fill:#0f1b33,color:#fff,stroke:#0f1b33`,
  },
  {
    id: "architecture",
    title: "System architecture",
    kind: "Component diagram",
    caption: "One REST API serves three clients. Residents are identified by a hashed device token; staff and operators sign in with JWT.",
    code: `flowchart LR
  subgraph Clients
    RA["Resident app<br/>React Native · Expo SDK 57"]
    CA["Collector app<br/>React Native · Expo SDK 57"]
    AW["Admin web + operator portal<br/>React 19 · Vite · Leaflet · Recharts"]
  end
  subgraph API["EcoPulse API · Node.js + Express 5"]
    direction TB
    MW["Auth middleware<br/>JWT · device token · role checks"]
    RT["16 route groups<br/>reports · pickups · operators · bins ·<br/>collectors · leave · chat · schedule …"]
    CT["Controllers<br/>business rules, fees, status changes"]
    MD["14 Mongoose models"]
    MW --> RT --> CT --> MD
  end
  DB[("MongoDB Atlas")]
  MB["Mapbox<br/>maps in mobile apps"]
  RA -- "HTTPS · JSON · X-Device-Token" --> MW
  CA -- "HTTPS · JSON · Bearer JWT" --> MW
  AW -- "HTTPS · JSON · Bearer JWT" --> MW
  MD --> DB
  RA -.-> MB
  CA -.-> MB`,
  },
  {
    id: "class",
    title: "Domain model",
    kind: "Class diagram",
    caption: "The main MongoDB collections and how they reference each other (key attributes only).",
    code: `classDiagram
  direction LR
  class User {
    name: String
    email: String
    role: admin | collector | viewer
  }
  class CommunityUser {
    name: String
    phone: String
    zone: String
    reportsCount: Number
    deviceTokenHash: String
  }
  class Collector {
    name: String
    email: String
    zone: Zone
    role: field_collector | zone_supervisor
    status: active | on-leave | inactive
    operatorId: ObjectId
    onDuty: Boolean
  }
  class Bin {
    binId: String
    zone: Zone
    type: General | Recyclable | Organic
    fillLevel: 0..100
    status: empty | optimal | warning | critical
    coordinates: lat, lng
  }
  class Report {
    location: String
    coordinates: lat, lng
    photo: String
    zone: String
    status: ReportStatus
    proof: photo, lat, lng, distanceMeters
    assign()
    submitProof()
    review()
  }
  class Operator {
    businessName: String
    zonesServed: Zone[]
    vehicleCount: Number
    pricing: by waste type and load
    status: pending | approved | rejected | suspended
    approve()
    suspend()
  }
  class PickupRequest {
    location: lat, lng, address, zone
    wasteType: String
    loadSize: small | medium | large
    fee: Number
    paymentMethod: cash | momo
    paymentStatus: pending | paid
    status: PickupStatus
    accept()
    advance()
    cancel()
    rate()
  }
  class LeaveRequest {
    startDate: String
    endDate: String
    reason: String
    status: pending | approved | declined | cancelled
  }
  class Notification {
    type: String
    title: String
    read: Boolean
  }
  class Schedule {
    zone: Zone
    day: String
    time: String
    wasteTypes: String[]
  }
  class Announcement {
    title: String
    message: String
    zone: String
    type: info | warning | urgent
  }
  class Application {
    name: String
    phone: String
    zone: String
    status: pending | approved | rejected
  }
  CommunityUser "1" --> "*" Report : submits
  CommunityUser "1" --> "*" PickupRequest : books
  Report "*" --> "0..1" Bin : about
  Report "*" --> "0..1" Collector : assignedCollector
  Bin "*" --> "0..1" Collector : assignedCollector
  Operator "1" --> "*" Collector : employs
  Operator "1" --> "*" PickupRequest : receives
  PickupRequest "*" --> "0..1" Collector : assigned worker
  Collector "1" --> "*" LeaveRequest : requests
  Collector "1" --> "*" Notification : receives
  Notification "*" --> "0..1" Report : about
  User "1" --> "*" Announcement : creates
  Application "0..1" --> "0..1" Collector : becomes`,
  },
  {
    id: "seq-report",
    title: "Reporting a full bin",
    kind: "Sequence diagram",
    caption: "The core loop, end to end, with the real API endpoints. The collector app checks for new notifications every 30 seconds.",
    code: `sequenceDiagram
  autonumber
  actor R as Resident
  participant RA as Resident app
  participant API as EcoPulse API
  participant DB as MongoDB
  participant AW as Admin web
  participant CA as Collector app
  actor C as Collector
  R->>RA: Take photo of full bin
  RA->>API: POST /api/reports (photo, GPS, zone)
  API->>DB: save Report (status = pending)
  API-->>RA: 201 Created
  AW->>API: GET /api/reports
  API-->>AW: open reports
  AW->>API: PATCH /api/reports/:id/assign (collector)
  API->>DB: status = assigned, create Notification
  loop every 30 s
    CA->>API: GET /api/notifications
  end
  API-->>CA: report_assigned
  C->>CA: Clear the bin, take proof photo
  CA->>API: POST /api/reports/:id/proof (photo, GPS)
  API->>API: distance from reported spot
  API->>DB: status = awaiting_review
  AW->>API: PATCH /api/reports/:id/review (approve)
  API->>DB: status = collected, notify collector
  RA->>API: GET /api/reports/mine
  API-->>RA: Collected + cleanup photo`,
  },
  {
    id: "seq-pickup",
    title: "Booking an on-demand pickup",
    kind: "Sequence diagram",
    caption: "The fee is always computed on the server from the operator’s pricing, never trusted from the app.",
    code: `sequenceDiagram
  autonumber
  actor R as Resident
  participant RA as Resident app
  participant API as EcoPulse API
  participant OP as Operator portal
  participant CA as Collector app (worker)
  RA->>API: GET /api/operators/available?zone=Molyko
  API-->>RA: approved operators + prices
  R->>RA: Choose operator, waste type, load size
  RA->>API: POST /api/pickups
  API->>API: compute fee from operator pricing
  API-->>RA: PickupRequest (requested)
  OP->>API: GET /api/pickups
  OP->>API: PATCH /api/pickups/:id/accept (worker)
  API-->>OP: accepted
  CA->>API: GET /api/pickups/assigned
  CA->>API: PATCH /api/pickups/:id/advance (en_route)
  CA->>API: PATCH /api/pickups/:id/advance (picked_up)
  CA->>API: PATCH /api/pickups/:id/advance (completed, paid cash)
  RA->>API: GET /api/pickups/mine
  API-->>RA: completed
  R->>RA: Rate the pickup
  RA->>API: POST /api/pickups/:id/rate`,
  },
  {
    id: "state-report",
    title: "Life of a report",
    kind: "State machine diagram",
    caption: "A rejected proof sends the job back to the collector; reassigning clears the old proof.",
    code: `stateDiagram-v2
  [*] --> pending: resident submits
  pending --> reviewed: admin reviews
  pending --> assigned: admin assigns collector
  reviewed --> assigned: admin assigns collector
  assigned --> assigned: reassigned (proof cleared)
  assigned --> awaiting_review: collector submits proof photo
  awaiting_review --> assigned: admin rejects (with reason)
  awaiting_review --> collected: admin approves
  collected --> [*]`,
  },
  {
    id: "state-pickup",
    title: "Life of an on-demand pickup",
    kind: "State machine diagram",
    caption: "Each step is time-stamped (acceptedAt, enRouteAt, pickedUpAt, completedAt).",
    code: `stateDiagram-v2
  [*] --> requested: resident books
  requested --> accepted: operator accepts + assigns worker
  requested --> declined: operator declines
  requested --> cancelled: resident cancels
  accepted --> cancelled: resident or operator cancels
  accepted --> en_route: worker sets off
  en_route --> picked_up: waste collected
  picked_up --> completed: cash payment confirmed
  completed --> [*]
  declined --> [*]
  cancelled --> [*]`,
  },
  {
    id: "state-operator",
    title: "Operator approval",
    kind: "State machine diagram",
    caption: "Only approved operators appear to residents. The council is the only role that can approve.",
    code: `stateDiagram-v2
  [*] --> pending: business self-registers
  pending --> approved: council approves
  pending --> rejected: council rejects
  approved --> suspended: council suspends
  suspended --> approved: council reinstates
  rejected --> [*]`,
  },
  {
    id: "deployment",
    title: "Deployment",
    kind: "Deployment diagram",
    caption: "Production layout scripted in infra/terraform. The mobile apps run on residents’ and collectors’ phones.",
    code: `flowchart LR
  subgraph Users["Users"]
    direction TB
    RA["Resident app<br/>Android / iOS"]
    CA["Collector app<br/>Android / iOS"]
    BR["Web browser<br/>council and operators"]
  end
  subgraph AWS["AWS"]
    direction TB
    CF["CloudFront CDN"] --> S3D["S3 bucket<br/>admin web build"]
    ECR["ECR<br/>container images"] --> AR["App Runner<br/>API container, auto-scaling"]
    SM["Secrets Manager<br/>JWT secret · DB URI"] --> AR
    AR -.-> S3P["S3 bucket<br/>photos (provisioned)"]
  end
  ATLAS[("MongoDB Atlas")]
  GH["GitHub Actions CI<br/>tests · lint · build"]
  BR -- "loads dashboard" --> CF
  BR -- "REST" --> AR
  RA -- "REST" --> AR
  CA -- "REST" --> AR
  AR --> ATLAS
  GH -. "pushes image" .-> ECR`,
  },
];
