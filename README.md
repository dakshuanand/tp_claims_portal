# Motor TP Claims Portal

Static, no-build front-end (plain HTML/CSS/JS). Just open `index.html` in a browser (or `npx serve .`).

## Flow
`#/` Persona hub → pick a profile → `#/p/<persona>` dashboard → Work Queue, Claims Search, Requirements, Legal Workbench, Reports → Claim 360° view.

## Structure
- `js/data/capabilities.js` – 312 requirements generated from Motor_TP_Claims_Requirement_Catalogue_V2.0.xlsx
- `js/core/store.js` – 1,248 deterministic mock claims, 23 configurable statuses, SLA logic, deterministic data models
- `js/core/personas.js` – 17 personas (statuses, KPIs, widgets). Add a persona = add one object.
- `js/core/ui.js` – icons, chips, SVG charts (bar/pie/donut/line); `shell.js` – sidebar/topbar/new-claim/search
- `js/pages/` – hub, dashboard, workqueue, claim, capabilities(+reports)

Replace the mock store with real APIs by swapping `TP.claims` / `TP.scopeOf`.

---

## Handler coverage

Implemented all 95 missing and partial Claims Handler requirements from `capabilities.js`:

### Part 1: Core Lifecycle Tabs
- **Accident & Police (Tab 4)**: `#43`, `#60`, `#62`, `#63`, `#64`, `#65`, `#66`, `#67`, `#68`, `#69`, `#70`, `#71`, `#72`
  - Accident details, GPS coordinates, penal sections booked, designated nodal officer (#71), DAR / police documents table with statuses (#60, #62–#66, #68–#70), e-DAR formal submissions & ack download (#72), intimation vs police comparison table (#67).
- **Investigation (Tab 5)**: `#73`, `#74`, `#75`, `#77`, `#79`, `#80`, `#201`, `#202`, `#203`
  - Referral details & triggers (#73), investigator agency & statutory TAT (#74), report findings review & recommendation (#75, #79), investigation costs breakdown (#77), evidence repository (#80), rule-based fraud triggers & red flags (#201–#203).
- **Liability & Quantum (Tab 6)**: `#81`, `#86`, `#89`, `#90`, `#92`, `#97`, `#99`, `#103`
  - Negligence assessment & fault apportionment (#81), liability decision buttons (#86), loss-conditioned compensation heads (Death #89, Injury #90, TPPD #92), settlement offer range recommendation (#97), independent TPPD property survey (#99), inter-insurer agreement tracking (#103).
- **Communications (Tab 10)**: `#217`, `#219`, `#220`, `#221`
  - Send statutory letter/notice template modal (#219), issued claimant & advocate letters (#217), omnichannel communication history log (#220), grievances & escalation tracker (#221).

### Part 2: Extended 360° Panes
- **Overview (Tab 1)**: `#17`, `#20`, `#29`, `#30`, `#31`, `#34`, `#239`
  - Claim classification, value band & EC Act status (#34), policy & endorsement details (#17, #20), catastrophe event & linked petitions (#29, #30), linked OD claim (#31), AI decision support & action prompts (#239).
- **Parties (Tab 3)**: `#38`, `#39`, `#41`, `#42`
  - Injury & medical treatment records (#38), third-party property damage (#39), other vehicles and co-insurers table (#41), eyewitness statements (#42).
- **Reserve & Payments (Tab 7)**: `#53`, `#58`, `#168`, `#171`, `#177`, `#180`, `#197`
  - Multi-lane litigation reserve approvals (#53), court interest provisioning (#58), payee disbursement & KYC/AML screening (#168, #171), core banking payment execution status (#177), discharge voucher (#180), statutory claim closure checklist (#197).
- **Documents (Tab 8)**: `#208`, `#209`, `#214`, `#215`
  - Document upload modal (#208), document completeness tracking & scan quality alert (#209), interactive document viewer modal (#214), AI-extracted document metadata cards (#215).
- **Legal / MACT (Tab 9)**: `#129`, `#130`, `#131`, `#132`, `#133`, `#134`, `#135`, `#137`, `#138`, `#139`, `#145`, `#148`, `#150`, `#165`
  - Pre-litigation settlement offer & 30d clock (#129, #130), FastDAR fast-track eligibility (#131, #132), consent award tracking (#133), Section 140 interim relief adjustment (#134, #135), tribunal final award details & pay-and-recover order (#137), EC Act proceedings (#138), Lok Adalat compromise (#139, #145), supplementary awards (#165), DoA multi-level approval chain (#148, #150).

### Part 3: FNOL & Intimation Modal
- `#3`, `#4`, `#8`, `#9`, `#10`, `#12`, `#16`, `#27`
  - Search by policy/vehicle/engine/chassis/Aadhaar with duplicate warning (#10, #27), e-DAR ack & IO details (#3), linked OD claim (#9), victims count (#12), event tag (#8), late intimation warning (>30d) (#16), save as TP notification (#4), NBNR parking (#10).

### Part 4: Work Queue Views
- `#15`, `#225`, `#226`, `#227`
  - Tasks & Diary view with resolution actions (#225, #226), On Hold queue with hold reasons & review dates (#227), Intimated Bucket for failed/pending ingestions with reprocess action (#15).

### Part 5: Dashboard
- `#230`
  - Statutory & Court Deadlines widget (#230) tracking MV Act, DAR statutory offer timelines, and court compliance dates.

### Part 6: Header More Actions
- `#35`, `#46`, `#48`, `#187`–`#196`, `#198`–`#200`, `#225`, `#227`
  - "More actions" dropdown menu on the claim view providing one-click access to Put on hold/Resume (#227), Add diary task (#225), Reassign handler (#35), Mark fraud red flag (#201), Submit for DoA approval (#148), Mark for pay-and-recover recovery (#187), and Duplicate verification (#27).
