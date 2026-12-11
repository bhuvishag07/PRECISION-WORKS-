# PrecisionWorks – AI-Powered Manufacturing Complaint and Root-Cause Analysis System

**Project:** PrecisionWorks – Manufacturing and Quality: Incident and Complaint Root-Cause Summariser

**Case Study:** 131  
**Domain:** Manufacturing, Quality Management, AI-Assisted Data Analysis  
**Dataset:** 100 Synthetic Manufacturing Complaints  
**Location:** Pune, Maharashtra, India

---

## 1.1 Project Title

**PrecisionWorks – AI-Powered Manufacturing Complaint and Root-Cause Analysis System**

**Project Category:** AI-Powered Full-Stack Web Application  
**Case Study:** 131  
**Domain:** Manufacturing Quality, Incident Analysis and Prompt Engineering  
**Organisation:** PrecisionWorks (Fictional Manufacturing Organisation)

## 1.2 Problem Statement

PrecisionWorks is a fictional precision machining and manufacturing organisation based in Pune, Maharashtra, operating three manufacturing facilities: Chakan, Bhosari and Talegaon.

The organisation receives approximately 400 manufacturing complaints every month. These complaints include machine breakdowns, component defects, equipment malfunctions, production interruptions, maintenance issues and safety-related observations.

Manufacturing complaints are generally recorded by operators and shift supervisors using unstructured natural-language descriptions. Similar incidents may be described differently depending on the reporting person, plant or situation.

For example:

- Machine stopped during production.
- Equipment suddenly shut down.
- Motor overheating caused interruption.

Although these descriptions may refer to related manufacturing problems, manually identifying patterns and assigning consistent root-cause categories requires considerable effort.

The existing manual process creates several challenges:

1. Time-consuming examination of complaint descriptions.
2. Inconsistent classification of similar manufacturing incidents.
3. Difficulty identifying recurring root-cause patterns.
4. Limited visibility into plant-wise complaint distribution.
5. Possibility of overlooking safety-related information.
6. Manual counting and reporting efforts.
7. Difficulty maintaining consistent incident documentation.

**Main Business Question:**

Which three root-cause categories account for the largest proportion of manufacturing complaints?

**Proposed Solution:**

PrecisionWorks is an AI-assisted manufacturing complaint analysis platform designed to convert unstructured complaint descriptions into structured incident information.

The system integrates a React frontend, Python FastAPI backend, Zapier automation and Google AI Studio Gemini for AI-assisted information extraction.

The extracted information is processed using deterministic Python classification and aggregation logic. The application then presents root-cause distributions, plant-wise comparisons, incident report drafts and validation information through an interactive dashboard.

An Excel export provides structured records, formula-based cross-checks and instructions for independent PivotTable verification.

The system follows a human-in-the-loop approach in which AI-generated information remains a draft until reviewed by the appropriate human supervisor.

## 1.3 Objectives

The primary objectives of PrecisionWorks are:

1. To develop an AI-powered manufacturing complaint analysis system.
2. To process structured CSV and JSON complaint datasets.
3. To extract relevant incident information from natural-language descriptions.
4. To convert unstructured complaints into structured JSON records.
5. To standardise manufacturing root-cause categories.
6. To identify the three most frequent root-cause categories.
7. To compare complaint distribution across the three manufacturing plants.
8. To identify uncertain classifications requiring additional investigation.
9. To identify and flag safety-related complaints.
10. To generate structured incident report drafts.
11. To implement automated AI processing through Zapier.
12. To use Gemini for manufacturing complaint information extraction.
13. To implement deterministic Python aggregation for reliable counting.
14. To introduce validation gates between processing stages.
15. To generate Excel workbooks for data verification.
16. To support human review and responsible AI usage.
17. To demonstrate prompt engineering and AI workflow automation.

## 1.4 System Overview and Architecture

PrecisionWorks follows a client-server architecture combined with an external AI automation workflow.

The React frontend provides the dashboard and user interaction layer. The FastAPI backend manages dataset processing, job creation, validation, aggregation, report generation and exports.

Zapier connects the backend with Google AI Studio Gemini. Once Gemini produces structured extraction results, Zapier sends the results back to FastAPI through a callback endpoint.

### 1.4.1 System Architecture

```text
                   APPLICATION USER
                         |
                         v
                   REACT FRONTEND
                         |
              +-----------+-----------+
              |           |           |
              v           v           v
           Overview    Dataset     AI Analysis
           Dashboard    Upload       Interface
              |           |           |
              +-----------+-----------+
                         |
                         v
                   FASTAPI BACKEND
                         |
              +-----------+-----------+
              |           |           |
              v           v           v
           Dataset     Job and     Validation
           Parsing     Batch       Gates
                       Management
                         |
                         v
                  ZAPIER WEBHOOK
                         |
                         v
                   FOUR-STEP ZAP
                         |
           +--------------+--------------+
           |              |              |
           v              v              v
        Step 1          Step 2         Step 3
       Catch Raw       Code by        Google AI
         Hook           Zapier        Studio Gemini
                                         |
                                         v
                                       Step 4
                                   Custom Request
                                     Callback
                                         |
                                         v
                                   FASTAPI BACKEND
                                         |
                          +---------------+---------------+
                          |               |               |
                          v               v               v
                     Extraction     Deterministic      Incident
                     Processing     Aggregation        Reports
                          |               |
                          +-------+-------+
                                  |
                                  v
                           REACT DASHBOARD
                                  |
                    +-------------+-------------+
                    |             |             |
                    v             v             v
                Root-Cause     Validation     Excel Export
                Intelligence   Dashboard      and CSV
```

### 1.4.2 Frontend Layer

The frontend is developed using React and Vite.

It provides the interactive dashboard through which users can access the different modules of the system.

Its responsibilities include:

- Displaying manufacturing complaint information.
- Presenting the raw synthetic dataset.
- Providing dataset upload functionality.
- Displaying AI processing status and progress.
- Presenting root-cause distribution charts.
- Displaying plant-wise comparisons.
- Showing structured incident reports.
- Providing validation and verification information.
- Supporting CSV and Excel workbook downloads.
- Displaying backend and Zapier connection information.

### 1.4.3 Backend Layer

The backend is developed using Python and FastAPI.

It acts as the central processing and orchestration layer between the frontend, Zapier and the analysis components.

Its responsibilities include:

- Receiving and parsing uploaded datasets.
- Validating required complaint fields.
- Creating analysis jobs and run identifiers.
- Dividing complaints into processing batches.
- Dispatching complaint data to Zapier.
- Receiving Gemini results through callback endpoints.
- Validating extracted information.
- Performing deterministic root-cause classification.
- Aggregating complaint statistics.
- Maintaining processing and validation information.
- Generating structured incident reports.
- Exporting CSV and Excel files.

### 1.4.4 AI Processing and Automation Layer

Zapier is used to connect FastAPI with Google AI Studio Gemini.

The integration uses a four-step automation workflow:

1. Webhooks by Zapier – Catch Raw Hook.
2. Code by Zapier – Parse and prepare the incoming complaint data.
3. Google AI Studio – Gemini processes the complaint using the extraction prompt.
4. Webhooks by Zapier – Custom Request sends the result back to FastAPI.

The configured processing architecture uses `BATCH_SIZE=1`, meaning one complaint is sent per Zapier execution.

### 1.4.5 Data Storage and Processing Layer

The application uses structured JSON files and a persistent file-backed job store for its current dataset and processing state.

The backend maintains:

- Raw complaint dataset.
- Uploaded dataset information.
- Analysis job details.
- Processing batch information.
- Received callback results.
- Classified complaint records.
- Incident report drafts.
- Validation and aggregation results.

The system does not require a separate database server for its current implementation.

### 1.4.6 Excel Export and Verification Layer

The backend uses Python's `openpyxl` library to generate Excel workbooks.

The workbook contains structured complaint records, classified information, formula-based count verification and instructions for creating a native Excel PivotTable.

This provides a way to compare application-generated counts with independently reviewed spreadsheet results.

## 1.5 Functional Modules

The application is divided into the following major functional modules.

### 1.5.1 Overview Dashboard

The Overview module provides a central summary of the manufacturing complaint analysis system.

It displays important information about the dataset, complaint distribution, analysis activity and incident reports.

Main responsibilities:

- Display total complaint information.
- Present root-cause distribution.
- Show plant-wise complaint statistics.
- Display recent analysis activity.
- Provide access to the major application modules.
- Present summary information for management review.

### 1.5.2 Raw Dataset and Prompt Library

This module provides access to the original manufacturing complaint dataset and the prompt engineering framework.

The raw dataset contains complaint information from all three manufacturing facilities.

The prompt library contains six structured prompt templates:

- EXT-v2.0 – Information Extraction.
- CLS-v2.0 – Category Classification.
- GRP-v1.0 – Mechanism-Based Grouping.
- CNT-v1.2 – Frequency and Top-Three Ranking.
- VER-v1.0 – Evidence Verification.
- RPT-v2.0 – Management Report Generation.

The interface allows users to examine the prompt structure and access the corresponding prompt information.

Only EXT-v2.0 is deployed in the current Gemini extraction step. The remaining templates provide a reusable framework for downstream analysis, validation and reporting.

### 1.5.3 Dataset Upload and Validation

This module allows users to upload manufacturing complaint datasets.

**Supported formats:**

- CSV
- XLSX

The backend parses the uploaded file and checks the required columns before accepting the dataset.

The parser supports recognised column aliases to make the upload process more flexible.

Main operations:

- Select a complaint dataset.
- Upload the selected file.
- Parse its contents.
- Validate required fields.
- Display row count and detected columns.
- Preview the uploaded records.
- Store valid dataset information for analysis.

The required input information includes:

- `complaint_id`
- `plant`
- `complaint_date`

The complaint description or an existing cause-related field provides the information needed for subsequent analysis.

### 1.5.4 AI Analysis and Processing Pipeline

This module manages the AI-assisted complaint processing workflow.

After a dataset is loaded, the frontend requests FastAPI to start an analysis job.

The backend creates a unique job identifier and run identifier, prepares complaint batches and dispatches the records to Zapier.

Gemini processes the complaint descriptions using the extraction prompt.

The returned results are sent to FastAPI through the callback endpoint.

Main operations:

- Start an analysis job.
- Track processing status.
- Display current processing stages.
- Monitor dispatched and received batches.
- Display processed complaint counts.
- Review validation gate information.
- Access the resulting analysis.

### 1.5.5 Root-Cause Intelligence

This module presents the distribution of manufacturing complaints according to their root-cause categories.

The system uses a standardised taxonomy of ten categories, including the Uncertain category.

The categories are:

1. Tool Wear / Tool Breakage.
2. Fixture / Clamping Issue.
3. Coolant System Failure.
4. Incorrect Machine Setup / Offset.
5. Spindle / Bearing Fault.
6. CNC Programming Error.
7. Raw Material Defect.
8. Measurement / Calibration Error.
9. Operator Procedure Deviation.
10. Uncertain.

The module provides:

- Ranked root-cause categories.
- Complaint counts.
- Category percentages.
- Distribution charts.
- Plant-wise root-cause comparison.
- Identification of uncertain complaints.

The three highest-frequency categories help management identify recurring manufacturing issues that may require attention.

### 1.5.6 Incident Reports

This module presents structured incident report drafts generated from the complaint processing workflow.

The report information can include:

- Complaint ID.
- Manufacturing plant.
- Complaint date.
- Machine and component information.
- Observed problem.
- Supporting evidence.
- Potential root cause.
- Severity.
- Safety-related information.
- Suggested corrective action.
- Confidence information.
- Human review status.

Reports are maintained as drafts and require human review.

The application also provides review-status functionality and CSV export for completed analysis results.

### 1.5.7 Validation and Verification

This module evaluates the integrity of the processing workflow and the consistency of the generated analysis.

It presents validation information, uncertain records, classification discrepancies, reliability-related information and responsible AI controls.

The system uses validation gates to check the information as it moves through the workflow.

It also distinguishes between arithmetic verification and the actual correctness of an AI classification.

Matching Python and Excel counts confirms numerical consistency; it does not independently establish that the AI identified the correct manufacturing cause.

### 1.5.8 Excel Export and Cross-Checking

The Excel export module generates a pivot-ready `.xlsx` workbook using `openpyxl`.

The workbook contains four sheets:

| Sheet | Purpose |
|---|---|
| Original_Complaints | Stores the original complaint records. |
| Classified_Records | Stores the classified complaint information. |
| Formula_Cross_Check | Uses COUNTIF formulas to compare category counts. |
| PivotTable_Instructions | Provides steps for creating a native Excel PivotTable. |

The Formula Cross-Check sheet compares the application-generated category counts with Excel formula counts.

The workbook is designed to support independent spreadsheet verification.

The backend generates the pivot-ready workbook and its instructions; a native Excel PivotTable is created and refreshed in Microsoft Excel using those instructions.

### 1.5.9 Settings and Zapier Integration

This module provides information about backend connectivity and the automation configuration.

It displays:

- FastAPI backend connection status.
- Zapier configuration status.
- AI provider information.
- Configured batch size.
- Request timeout information.
- Four-step Zapier workflow details.
- Credential storage and security information.

Sensitive configuration values are maintained on the backend and are not displayed in the frontend.

## 1.6 Technology Stack Used

| Technology | Purpose |
|---|---|
| React 19 | Frontend component development |
| Vite | Frontend development and build tooling |
| JavaScript | Frontend application logic |
| CSS | Dashboard styling and layouts |
| Python | Backend logic and data processing |
| FastAPI | REST API development |
| Pydantic | Request and callback data validation |
| Zapier | No-code workflow automation |
| Code by Zapier | Input parsing and preparation |
| Google AI Studio Gemini | AI-assisted complaint extraction |
| JSON | Structured complaint and processing data |
| CSV | Dataset input and report export |
| openpyxl | Excel workbook generation |
| HTTPX | Backend HTTP communication |
| python-dotenv | Environment configuration |
| Uvicorn | FastAPI application server |

## 1.7 Concepts and Technologies Demonstrated

### 1.7.1 Generative AI and AI-Assisted Extraction

Gemini is used to interpret natural-language manufacturing complaints and extract relevant incident information.

The purpose is to convert unstructured descriptions into structured information that can be processed by the backend.

### 1.7.2 Prompt Engineering

The project uses a structured prompt framework based on six building blocks:

1. Role – Defines the AI's role as a manufacturing quality incident extraction specialist.
2. Context – Explains the PrecisionWorks manufacturing environment.
3. Task – Specifies the information that must be extracted.
4. Constraints – Defines rules against fabrication and unsupported conclusions.
5. Examples – Demonstrates expected input and output behaviour.
6. Format – Specifies the required structured JSON output.

### 1.7.3 Structured JSON Output

JSON is used as the communication format between the automation workflow and backend.

It allows extracted complaint information to be represented in a consistent, machine-readable structure.

### 1.7.4 No-Code Automation

Zapier connects the backend with Gemini without requiring a separately developed integration server for every processing stage.

The four-step workflow handles input reception, code-based preparation, AI extraction and result callbacks.

### 1.7.5 Webhooks and API Integration

Webhooks allow different applications to communicate automatically when an event occurs.

FastAPI sends complaint data to Zapier, and Zapier sends the AI processing results back to the backend through a callback endpoint.

### 1.7.6 REST API Development

FastAPI provides HTTP endpoints for dataset operations, analysis jobs, callback handling, review updates and exports.

Common HTTP methods include:

| Method | Purpose |
|---|---|
| GET | Retrieve information |
| POST | Submit or create information |

### 1.7.7 Data Validation

Validation checks whether incoming data follows the expected structure and whether processing results satisfy the defined rules.

The project uses validation gates to identify missing information, invalid records, duplicate identifiers and inconsistent category counts.

### 1.7.8 Deterministic Classification

After AI extraction, Python applies predefined keyword-based category rules to the extracted potential cause and supporting evidence.

This creates a standardised classification mechanism rather than relying entirely on unrestricted AI-generated category names.

Ambiguous cases are assigned to the Uncertain category.

### 1.7.9 Data Aggregation and Analysis

Python aggregation calculates category frequencies, percentages, plant-wise distributions, severity information and safety-related counts.

The aggregation process is deterministic and separate from the AI extraction stage.

### 1.7.10 Human-in-the-Loop AI

AI-generated classifications and incident reports are treated as recommendations or drafts.

A human supervisor remains responsible for reviewing important information and making final operational decisions.

### 1.7.11 Excel Automation

The `openpyxl` library allows Python to create and format Excel workbooks programmatically.

The project uses it to create structured worksheets and formula-based verification.

### 1.7.12 Environment Configuration and Security

Environment variables are used to configure integration settings and sensitive values.

The backend uses callback authentication and keeps sensitive credentials outside the frontend.

## 1.8 Implementation Approach

The project was implemented through the following stages.

**Stage 1 – Problem Identification and Requirement Analysis**

Identified the challenges associated with manually reviewing and classifying manufacturing complaints.

Defined the main business objective of identifying the three most frequent root-cause categories.

**Stage 2 – Dataset Preparation**

Prepared a synthetic dataset containing 100 manufacturing complaint records across the three Pune plants.

Each raw complaint contains a complaint identifier, date, plant and natural-language description.

**Stage 3 – Frontend Development**

Developed the React dashboard and organised it into separate functional modules.

Implemented dashboard navigation, dataset upload, analysis monitoring, root-cause visualisation, incident reports and validation interfaces.

**Stage 4 – Backend Development**

Developed the FastAPI application to handle dataset processing, API requests, job management and analysis operations.

**Stage 5 – Dataset Parsing and Validation**

Implemented CSV and Excel parsing, column recognition and input validation.

**Stage 6 – Prompt Engineering**

Designed the six-prompt framework and the deployed EXT-v2.0 extraction prompt.

Defined negative constraints to prevent unsupported information from being invented.

**Stage 7 – Zapier Integration**

Configured the four-step Zapier workflow to receive complaint data, prepare it, process it through Gemini and return the result to FastAPI.

**Stage 8 – AI Extraction and Classification**

Implemented Gemini response parsing and Python-based deterministic classification.

The extracted information is transformed into classified complaint records and incident report drafts.

**Stage 9 – Aggregation and Validation**

Implemented Python aggregation and validation gates to check record consistency, category counts and reporting requirements.

**Stage 10 – Reporting and Excel Export**

Developed structured incident report outputs and Excel workbook generation using `openpyxl`.

**Stage 11 – Testing and Verification**

Performed backend integration checks, frontend build validation, structured output checks and a live five-complaint end-to-end pipeline test.

**Stage 12 – Responsible AI Review**

Introduced uncertain classification handling, safety flags, human review requirements and responsible AI controls.

## 1.9 Application Workflows

### 1.9.1 Dataset Upload Workflow

```text
User Opens Dataset Upload
            |
            v
      Select CSV / XLSX
            |
            v
       Upload File
            |
            v
     FastAPI Receives File
            |
            v
       Parse Dataset
            |
            v
      Validate Columns
            |
            v
    Display Dataset Preview
            |
            v
     Store Valid Dataset
            |
            v
       Ready for Analysis
```

### 1.9.2 AI Complaint Processing Workflow

```text
React Frontend
      |
      v
FastAPI Creates Analysis Job
      |
      v
Assign Job ID and Run ID
      |
      v
Prepare Complaint Batches
      |
      v
Zapier Catch Raw Hook
      |
      v
Code by Zapier
      |
      v
Google AI Studio Gemini
      |
      v
Structured JSON Extraction
      |
      v
Zapier Custom Request Callback
      |
      v
FastAPI Receives Results
      |
      v
Validate Extracted Information
      |
      v
Deterministic Python Classification
      |
      v
Python Aggregation
      |
      v
Validation and Reporting
      |
      v
React Dashboard
```

### 1.9.3 Root-Cause Analysis Workflow

```text
Classified Complaint Records
            |
            v
  Extract Root-Cause Category
            |
            v
    Group Similar Categories
            |
            v
   Calculate Category Counts
            |
            v
  Calculate Percentages
            |
            v
   Rank Root-Cause Categories
            |
            v
   Identify Top Three Causes
            |
            v
  Compare Three Plant Locations
            |
            v
  Display Dashboard Analytics
```

### 1.9.4 Incident Report Workflow

```text
Manufacturing Complaint
          |
          v
    Gemini Extraction
          |
          v
  Structured Incident Details
          |
          v
   Python Transformation
          |
          v
  Incident Report Draft
          |
          v
   Pending Human Review
          |
          v
  Supervisor Reviews Report
          |
          v
   Review Status Updated
          |
          v
    CSV Report Export
```

### 1.9.5 Excel Verification Workflow

```text
Classified Complaint Records
            |
            v
  Python Aggregation
            |
            v
   Generate Excel Workbook
            |
        +-----+------+
        |     |      |
        v     v      v
      Raw  Classified Formula
     Data   Records  Cross-Check
        |     |      |
        +-----+------+
            |
            v
   Open Workbook in Excel
            |
            v
  Create Native PivotTable
            |
            v
  Compare Category Counts
            |
            v
  Verify Arithmetic Consistency
```

## 1.10 Application Execution

### 1.10.1 Prerequisites

- Python 3.10 or later.
- Node.js and npm.
- Git.
- Zapier account.
- Google AI Studio Gemini access.
- Required backend environment configuration.

### 1.10.2 Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <PROJECT_FOLDER>
```

### 1.10.3 Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment on macOS or Linux:

```bash
source .venv/bin/activate
```

Install the required Python packages:

```bash
pip install -r requirements.txt
```

### 1.10.4 Configure Environment Variables

Create a local `.env` file inside the backend directory using `.env.example` as the reference.

Configure the following variables with your own integration values:

```env
ZAPIER_WEBHOOK_URL=<YOUR_ZAPIER_CATCH_HOOK_URL>
ZAPIER_CALLBACK_SECRET=<YOUR_CALLBACK_SECRET>
PUBLIC_CALLBACK_URL=<YOUR_PUBLIC_BACKEND_URL>
BATCH_SIZE=1
REQUEST_TIMEOUT_SECONDS=60
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Do not commit actual API credentials, webhook URLs, callback secrets or other private configuration values to GitHub.

### 1.10.5 Start the Backend

From the backend directory:

```bash
uvicorn app.main:app --reload --port 8000
```

The FastAPI backend runs locally at:

```text
http://127.0.0.1:8000
```

The API health endpoint is:

```text
http://127.0.0.1:8000/api/health
```

FastAPI documentation is available at:

```text
http://127.0.0.1:8000/docs
```

### 1.10.6 Frontend Setup

Open another terminal and navigate to the dashboard directory:

```bash
cd dashboard
```

Install frontend dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Open the local frontend URL displayed in the terminal. The default Vite development URL is:

```text
http://localhost:5173
```

The Vite configuration proxies `/api` requests to the local FastAPI backend.

### 1.10.7 Production Build

From the dashboard directory:

```bash
npm run build
```

To preview the production build:

```bash
npm run preview
```

## 1.11 API Endpoints

The FastAPI backend provides the following major endpoints.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend and integration status. |
| GET | `/api/dataset/raw` | Retrieve the raw synthetic dataset. |
| POST | `/api/dataset/raw/load` | Load the built-in dataset into the session. |
| GET | `/api/export/raw/{fmt}` | Export raw data as CSV or JSON. |
| POST | `/api/upload/preview` | Upload, parse and preview a dataset. |
| POST | `/api/analyze` | Start an AI analysis job. |
| POST | `/api/jobs/{job_id}/retry-failed` | Retry failed or missing batches. |
| POST | `/api/webhooks/zapier-results` | Receive Zapier processing callbacks. |
| GET | `/api/jobs/{job_id}` | Retrieve analysis job status and results. |
| POST | `/api/reports/{complaint_id}/review` | Update incident report review information. |
| GET | `/api/export/csv/{job_id}` | Export incident report information as CSV. |
| GET | `/api/export/pivot-workbook` | Generate a pivot-ready Excel workbook. |

## 1.12 Dataset and Root-Cause Analysis

### 1.12.1 Dataset Description

The project uses a synthetic manufacturing complaint dataset containing 100 records.

The records are distributed across three manufacturing plants:

| Manufacturing Plant | Complaints |
|---|---:|
| Chakan | 31 |
| Bhosari | 37 |
| Talegaon | 32 |
| **Total** | **100** |

Each raw complaint contains four fields:

| Field | Description |
|---|---|
| complaint_id | Unique complaint identifier. |
| complaint_date | Date of the complaint. |
| plant | Manufacturing plant where the complaint was recorded. |
| description | Natural-language complaint description. |

All dataset records are synthetic and do not contain real employee personal information.

### 1.12.2 Baseline Root-Cause Distribution

The saved baseline classification dataset contains the following category distribution:

| Rank | Root-Cause Category | Count | Percentage |
|---:|---|---:|---:|
| 1 | Tool Wear / Tool Breakage | 22 | 22% |
| 2 | Fixture / Clamping Issue | 17 | 17% |
| 3 | Coolant System Failure | 14 | 14% |
| 4 | Incorrect Machine Setup / Offset | 11 | 11% |
| 5 | Spindle / Bearing Fault | 9 | 9% |
| 6 | CNC Programming Error | 7 | 7% |
| 7 | Raw Material Defect | 7 | 7% |
| 8 | Measurement / Calibration Error | 6 | 6% |
| 9 | Uncertain | 4 | 4% |
| 10 | Operator Procedure Deviation | 3 | 3% |
| | **Total** | **100** | **100%** |

The top three categories account for:

**53 complaints out of 100, representing 53% of the baseline dataset.**

These figures describe the saved baseline classification dataset and should be distinguished from results produced by a separate live AI execution.

## 1.13 Testing and Validation

The project includes backend, frontend, integration and data-validation checks.

### 1.13.1 Dataset Validation

- Verify CSV and XLSX file parsing.
- Check required column availability.
- Validate complaint identifiers.
- Verify that valid records are loaded.
- Display uploaded data previews.
- Reject unsupported file formats.

### 1.13.2 AI Extraction Testing

- Verify that Gemini returns structured extraction information.
- Check that complaint IDs match the original input.
- Verify that missing information is represented appropriately.
- Check that supporting evidence is retained.
- Verify that extracted information can be transformed into application records.

### 1.13.3 Classification Testing

- Verify predefined root-cause categories.
- Check deterministic classification rules.
- Verify uncertain classification handling.
- Compare classification information with supplied ground-truth labels where available.

### 1.13.4 Integration Testing

- Verify FastAPI endpoint availability.
- Test dataset upload and analysis-job creation.
- Verify Zapier webhook integration.
- Check callback data structure.
- Verify job status updates.
- Check the connection between frontend and backend.

### 1.13.5 Aggregation Testing

- Verify category counts.
- Verify category percentages.
- Check plant-wise distributions.
- Check uncertain complaint counts.
- Verify that duplicate complaint identifiers do not inflate totals.
- Check that category totals reconcile with the number of records.

### 1.13.6 Excel Verification

- Verify the original complaint sheet.
- Verify the classified records sheet.
- Check COUNTIF formula generation.
- Compare formula counts with application-generated counts.
- Use the workbook instructions to create a native Excel PivotTable.

### 1.13.7 Human Review Testing

- Verify that incident reports have a review status.
- Check that supervisors can update review information.
- Ensure that safety-related information is visible for human review.
- Maintain human responsibility for important operational decisions.

## 1.14 Results and Observations

PrecisionWorks demonstrates how AI-assisted extraction and automated data processing can support manufacturing complaint analysis.

### Major Outcomes

1. A centralised manufacturing complaint analysis dashboard.
2. A synthetic dataset containing 100 complaint records.
3. Dataset upload and parsing functionality.
4. AI-assisted extraction using Google AI Studio Gemini.
5. A four-step Zapier automation workflow.
6. Structured JSON-based processing.
7. Deterministic Python root-cause classification.
8. Automated category counting and percentage calculation.
9. Plant-wise complaint distribution analysis.
10. Identification of uncertain complaint records.
11. Structured incident report generation.
12. Human review and safety-related controls.
13. Excel workbook generation using openpyxl.
14. Formula-based category count verification.
15. Validation and responsible AI monitoring.

### Key Analytical Findings

The saved baseline dataset identifies the following three most frequent root-cause categories:

- Tool Wear / Tool Breakage – 22 complaints.
- Fixture / Clamping Issue – 17 complaints.
- Coolant System Failure – 14 complaints.

Together, these categories represent 53% of the baseline complaint dataset.

The analysis provides management with a structured overview of recurring manufacturing issues and supports prioritisation of further investigation.

### Technical Observations

- React provides a modular interface for accessing different analysis functions.
- FastAPI separates backend processing from frontend presentation.
- Zapier connects external applications through an automated workflow.
- Gemini assists with extracting information from natural-language complaints.
- Python applies deterministic classification and aggregation rules.
- Validation gates help maintain consistency between processing stages.
- Excel exports support independent numerical verification.
- Human oversight prevents AI-generated recommendations from becoming automatic operational decisions.

## 1.15 Responsible AI and Limitations

Responsible AI is an important part of the PrecisionWorks design.

### Privacy

The project uses synthetic complaint records rather than real employee personal information.

Sensitive integration credentials are maintained in backend environment configuration.

### Bias and Fairness

Different plants may use different terminology to describe similar manufacturing incidents.

Standardised categories and an Uncertain classification option help reduce forced classification.

### Hallucination Prevention

The extraction prompt includes constraints that instruct Gemini to:

- Use only information supported by the complaint.
- Avoid inventing missing details.
- Preserve original complaint identifiers.
- Separate observed symptoms from potential causes.
- Use null for unavailable information.
- Avoid making final root-cause decisions.

### Human Oversight

The application follows a human-in-the-loop approach.

AI-generated information is treated as a draft. Supervisors and relevant quality or safety personnel remain responsible for reviewing classifications, incident reports and safety-related recommendations.

### Excel Verification

Matching counts between Python aggregation and Excel formulas verifies arithmetic consistency. It does not independently prove that an AI-generated root-cause classification is correct.

### Limitations

- The dataset is synthetic and may not represent every real manufacturing scenario.
- AI extraction depends on the clarity and completeness of complaint descriptions.
- Keyword-based classification may not resolve every ambiguous manufacturing situation.
- Suggested corrective actions require review by qualified personnel.
- Human verification remains necessary before operational decisions.
- Further evaluation using real, appropriately authorised manufacturing data would be required before production deployment.

## 1.16 Conclusion

PrecisionWorks demonstrates the development of an AI-powered manufacturing complaint and root-cause analysis system using modern web technologies, AI tools and workflow automation.

The project addresses the challenge of manually reviewing unstructured manufacturing complaints by integrating AI-assisted information extraction, structured data processing, deterministic classification, automated aggregation and spreadsheet-based verification.

The React frontend provides an interactive dashboard, while FastAPI manages backend operations and communication with Zapier. Google AI Studio Gemini supports natural-language information extraction, and Python processes the resulting information into structured complaint records and analysis results.

The project also demonstrates practical prompt engineering, webhook integration, JSON processing, REST API development, Excel automation and responsible AI principles.

By combining automated processing with human review, PrecisionWorks provides a structured approach to identifying recurring manufacturing issues while keeping important operational decisions under human control.

Overall, the project demonstrates how generative AI and workflow automation can be integrated into a practical manufacturing quality analysis application.

## 1.17 Screenshots

### 1. Overview Dashboard

![Overview Dashboard](https://github.com/user-attachments/assets/49b3aa0d-0371-452c-b7da-f0a8d045ef52)

### 2. Raw Dataset and Prompt Library

![Raw Dataset and Prompt Library](https://github.com/user-attachments/assets/08a85cd3-dabd-4a6e-aa5f-3df911622419)

### 3. Dataset Upload and Preview

![Dataset Upload and Preview](https://github.com/user-attachments/assets/8ccf7001-7f3b-420c-953a-dfcde6203c2d)

### 4. AI Analysis Pipeline

![AI Analysis Pipeline](https://github.com/user-attachments/assets/60c1204f-7941-472e-a4e2-9b9b955334b2)

### 5. Four-Step Zapier Workflow

![Four-Step Zapier Workflow](https://github.com/user-attachments/assets/2c1ee635-b828-4463-81fe-de5fe647f8af)

### 6. Root-Cause Intelligence Dashboard

![Root-Cause Intelligence Dashboard](https://github.com/user-attachments/assets/dafa112a-a6f6-4e90-89e9-70afa5152473)

### 7. Structured Incident Reports

![Structured Incident Reports](https://github.com/user-attachments/assets/50545aa1-eb00-4e98-9df6-134a991ba687)

### 8. Validation and Verification Dashboard

![Validation and Verification Dashboard](https://github.com/user-attachments/assets/0a516215-4ca4-4171-8e83-2635fea383d2)

### 9. Excel Workbook and Cross-Check

![Excel Workbook and Cross-Check](https://github.com/user-attachments/assets/1be9de3e-f4a3-4426-baaf-1e3354af4d9c)

## Developed By

**Bhuvisha Gohil**

**Roll Number:** 150096725190

**Degree:** B.Tech – Computer Science and Engineering  
**University:** ITM Skills University, Kharghar  
**Cohort:** Demis Hassabis  
**Academic Batch:** 2025–2029

**Project:** Case Study 131 – PrecisionWorks  
**Subject:** AI Tools and Prompt Engineering
