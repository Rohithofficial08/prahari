-- PRAHARI — Catalyst Data Store table creation
-- Paste ONE statement at a time into the Data Store console command line.
-- Catalyst auto-adds ROWID/CREATORID/CREATEDTIME/MODIFIEDTIME to every table.
-- Order matters only for your sanity; Data Store has no enforced FKs.

-- ===== 1. Lookup / master tables =====

CREATE TABLE State (
  StateID INT,
  StateName VARCHAR(100),
  NationalityID INT,
  Active BOOLEAN
);

CREATE TABLE District (
  DistrictID INT,
  DistrictName VARCHAR(100),
  StateID INT,
  Active BOOLEAN
);

CREATE TABLE UnitType (
  UnitTypeID INT,
  UnitTypeName VARCHAR(100),
  CityDistState VARCHAR(20),
  Hierarchy INT,
  Active BOOLEAN
);

CREATE TABLE Rank (
  RankID INT,
  RankName VARCHAR(100),
  Hierarchy INT,
  Active BOOLEAN
);

CREATE TABLE Designation (
  DesignationID INT,
  DesignationName VARCHAR(100),
  Active BOOLEAN,
  SortOrder INT
);

CREATE TABLE CaseCategory (
  CaseCategoryID INT,
  LookupValue VARCHAR(50)
);

CREATE TABLE GravityOffence (
  GravityOffenceID INT,
  LookupValue VARCHAR(50)
);

CREATE TABLE CaseStatusMaster (
  CaseStatusID INT,
  CaseStatusName VARCHAR(100)
);

CREATE TABLE CrimeHead (
  CrimeHeadID INT,
  CrimeGroupName VARCHAR(150),
  Active BOOLEAN
);

CREATE TABLE Act (
  ActCode VARCHAR(20),
  ActDescription VARCHAR(255),
  ShortName VARCHAR(50),
  Active BOOLEAN
);

CREATE TABLE OccupationMaster (
  OccupationID INT,
  OccupationName VARCHAR(100)
);

CREATE TABLE ReligionMaster (
  ReligionID INT,
  ReligionName VARCHAR(100)
);

CREATE TABLE CasteMaster (
  caste_master_id INT,
  caste_master_name VARCHAR(100)
);

-- ===== 2. Org / classification tables =====

CREATE TABLE Unit (
  UnitID INT,
  UnitName VARCHAR(150),
  TypeID INT,
  ParentUnit INT,
  NationalityID INT,
  StateID INT,
  DistrictID INT,
  Active BOOLEAN
);

CREATE TABLE Court (
  CourtID INT,
  CourtName VARCHAR(200),
  DistrictID INT,
  StateID INT,
  Active BOOLEAN
);

CREATE TABLE CrimeSubHead (
  CrimeSubHeadID INT,
  CrimeHeadID INT,
  CrimeHeadName VARCHAR(150),
  SeqID INT
);

CREATE TABLE Section (
  ActCode VARCHAR(20),
  SectionCode VARCHAR(20),
  SectionDescription VARCHAR(255),
  Active BOOLEAN
);

CREATE TABLE CrimeHeadActSection (
  CrimeHeadID INT,
  ActCode VARCHAR(20),
  SectionCode VARCHAR(20)
);

CREATE TABLE Employee (
  EmployeeID INT,
  DistrictID INT,
  UnitID INT,
  RankID INT,
  DesignationID INT,
  KGID VARCHAR(20),
  FirstName VARCHAR(100),
  EmployeeDOB DATE,
  GenderID INT,
  BloodGroupID INT,
  PhysicallyChallenged BOOLEAN,
  AppointmentDate DATE
);

-- ===== 3. Core FIR tables =====

CREATE TABLE CaseMaster (
  CaseMasterID INT,
  CrimeNo VARCHAR(30),
  CaseNo VARCHAR(15),
  CrimeRegisteredDate DATE,
  PolicePersonID INT,
  PoliceStationID INT,
  CaseCategoryID INT,
  GravityOffenceID INT,
  CrimeMajorHeadID INT,
  CrimeMinorHeadID INT,
  CaseStatusID INT,
  CourtID INT,
  IncidentFromDate DATETIME,
  IncidentToDate DATETIME,
  InfoReceivedPSDate DATETIME,
  latitude DOUBLE,
  longitude DOUBLE,
  BriefFacts TEXT
);

CREATE TABLE ComplainantDetails (
  ComplainantID INT,
  CaseMasterID INT,
  ComplainantName VARCHAR(100),
  AgeYear INT,
  OccupationID INT,
  ReligionID INT,
  CasteID INT,
  GenderID INT
);

CREATE TABLE Victim (
  VictimMasterID INT,
  CaseMasterID INT,
  VictimName VARCHAR(100),
  AgeYear INT,
  GenderID INT,
  VictimPolice VARCHAR(2)
);

CREATE TABLE Accused (
  AccusedMasterID INT,
  CaseMasterID INT,
  AccusedName VARCHAR(100),
  AgeYear INT,
  GenderID INT,
  PersonID VARCHAR(5)
);

CREATE TABLE ActSectionAssociation (
  CaseMasterID INT,
  ActID VARCHAR(20),
  SectionID VARCHAR(20),
  ActOrderID INT,
  SectionOrderID INT
);

CREATE TABLE ArrestSurrender (
  ArrestSurrenderID INT,
  CaseMasterID INT,
  ArrestSurrenderTypeID INT,
  ArrestSurrenderDate DATE,
  ArrestSurrenderStateId INT,
  ArrestSurrenderDistrictId INT,
  PoliceStationID INT,
  IOID INT,
  CourtID INT,
  AccusedMasterID INT,
  IsAccused BOOLEAN,
  IsComplainantAccused BOOLEAN
);

CREATE TABLE ChargesheetDetails (
  CSID INT,
  CaseMasterID INT,
  csdate DATETIME,
  cstype VARCHAR(1),
  PolicePersonID INT
);

-- ===== 4. PRAHARI intelligence-layer tables =====

CREATE TABLE InvestigationChecklist (
  ChecklistID INT,
  CaseMasterID INT,
  StepName VARCHAR(60),
  IsCompleted BOOLEAN,
  CompletedDate DATE
);

CREATE TABLE CaseEmbeddings (
  CaseMasterID INT,
  Embedding TEXT,
  ModelName VARCHAR(50)
);

CREATE TABLE CopilotAuditLog (
  LogID INT,
  CaseMasterID INT,
  UserID VARCHAR(100),
  RecommendationType VARCHAR(50),
  RecommendationText TEXT,
  EvidenceJSON TEXT,
  CreatedAt DATETIME
);
