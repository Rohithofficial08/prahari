# PRAHARI — Catalyst Data Store Schema & Import Guide

Mirrors the official KSP "Police FIR System — ER Diagram" PDF exactly (table and
column names), plus PRAHARI-owned tables marked ⭐.

Catalyst Data Store notes:
- Every table automatically gets `ROWID`, `CREATORID`, `CREATEDTIME`, `MODIFIEDTIME` — we keep the schema's own ID columns (`CaseMasterID` etc.) as plain `int` columns and join on them in ZCQL.
- Catalyst column types used: `int`, `bigint`, `varchar`, `text`, `double`, `date`, `datetime`, `boolean`.
- Import CSVs from `seed-output/` via Console → Data Store → table → **Import Data**, or via the bulk-load script (coming in `scripts/`).

## Import order (parents before children)

1. State, District, UnitType, Rank, Designation, CaseCategory, GravityOffence, CaseStatusMaster, CrimeHead, Act, OccupationMaster, ReligionMaster, CasteMaster
2. Unit, Court, CrimeSubHead, Section
3. Employee, CrimeHeadActSection
4. CaseMaster
5. ComplainantDetails, Victim, Accused, ActSectionAssociation, ChargesheetDetails, InvestigationChecklist
6. ArrestSurrender

## Tables

### CaseMaster
| Column | Type |
|---|---|
| CaseMasterID | int |
| CrimeNo | varchar(30) |
| CaseNo | varchar(15) |
| CrimeRegisteredDate | date |
| PolicePersonID | int |
| PoliceStationID | int |
| CaseCategoryID | int |
| GravityOffenceID | int |
| CrimeMajorHeadID | int |
| CrimeMinorHeadID | int |
| CaseStatusID | int |
| CourtID | int |
| IncidentFromDate | datetime |
| IncidentToDate | datetime |
| InfoReceivedPSDate | datetime |
| latitude | double |
| longitude | double |
| BriefFacts | text |

### ComplainantDetails
ComplainantID int, CaseMasterID int, ComplainantName varchar(100), AgeYear int,
OccupationID int, ReligionID int, CasteID int, GenderID int

### Victim
VictimMasterID int, CaseMasterID int, VictimName varchar(100), AgeYear int,
GenderID int, VictimPolice varchar(2)

### Accused
AccusedMasterID int, CaseMasterID int, AccusedName varchar(100), AgeYear int,
GenderID int, PersonID varchar(5)

### ActSectionAssociation
CaseMasterID int, ActID varchar(10), SectionID varchar(10), ActOrderID int, SectionOrderID int
*(Note: PDF says INT FKs to Act/Section, but Act PK is `ActCode` VARCHAR — we store the codes directly.)*

### ArrestSurrender
ArrestSurrenderID int, CaseMasterID int, ArrestSurrenderTypeID int,
ArrestSurrenderDate date, ArrestSurrenderStateId int, ArrestSurrenderDistrictId int,
PoliceStationID int, IOID int, CourtID int, AccusedMasterID int, IsAccused boolean,
IsComplainantAccused boolean

### ChargesheetDetails
CSID int, CaseMasterID int, csdate datetime, cstype varchar(1), PolicePersonID int

### Act / Section / CrimeHead / CrimeSubHead / CrimeHeadActSection
As per PDF: Act(ActCode varchar PK-like, ActDescription varchar, ShortName varchar, Active boolean);
Section(ActCode varchar, SectionCode varchar, SectionDescription varchar, Active boolean);
CrimeHead(CrimeHeadID int, CrimeGroupName varchar, Active boolean);
CrimeSubHead(CrimeSubHeadID int, CrimeHeadID int, CrimeHeadName varchar, SeqID int);
CrimeHeadActSection(CrimeHeadID int, ActCode varchar, SectionCode varchar)

### Org / lookup tables
State, District, Unit, UnitType, Rank, Designation, Employee, Court, CaseCategory,
GravityOffence, CaseStatusMaster, OccupationMaster, ReligionMaster, CasteMaster —
columns exactly as in the PDF (see the CSV headers in `seed-output/`).

> **Bias safeguard:** ReligionMaster/CasteMaster exist only for schema fidelity and
> are seeded with a single "Not Recorded" row. No AI feature reads them.

## ⭐ PRAHARI tables (our intelligence layer)

### InvestigationChecklist
Standard investigation steps per case → powers Gap Detection + Investigation Score.
| Column | Type |
|---|---|
| ChecklistID | int |
| CaseMasterID | int |
| StepName | varchar(60) |
| IsCompleted | boolean |
| CompletedDate | date |

### CaseEmbeddings (created at runtime, not seeded)
| Column | Type |
|---|---|
| CaseMasterID | int |
| Embedding | text (JSON array) |
| ModelName | varchar(50) |

### CopilotAuditLog (created later — feature 20)
LogID int, CaseMasterID int, UserID varchar, RecommendationType varchar,
RecommendationText text, EvidenceJSON text, CreatedAt datetime
