export const TEMPLATE_TIMESHEET_SUBMIT_REMINDER = `Hello <strong>#_NAME_#</strong>,<br>
<h2>A polite reminder message stating that the timesheet submission deadline is approaching.
Please Submit your #_TIMESHEET_MONTH_CYCLE_# Timesheets in SQEMS system.</h2>
<br/>
<p>Here is the details as follows</p>
<table>
    <tr><td><span style="font-weight:bold">Employee ID :</span></td><td>#_EMPLOYEE_ID_#</td></tr>
    <tr><td><span style="font-weight:bold">Employee Name :</span></td><td>#_NAME_#</td></tr>
    <tr><td><span style="font-weight:bold">Work Order ID :</span></td><td>#_WORKORDER_ID_#</td></tr>
    <tr><td><span style="font-weight:bold">Timesheet Month :</span></td><td>#_TIMESHEET_MONTH_#</td></tr>
    <tr><td><span style="font-weight:bold">Timesheet Cycle :</span></td><td>#_TIMESHEET_CYCLE_#</td></tr>
</table>
<br/>
<br/>
<p>Please click the link below to login to your SQMS account for more details</p>
<br/>
<div style="text-align:center"> 
    <a href="#_SITE_URL_#/timesheet/my-timesheet-list" style="padding:5px 5px; color:#237964; border-redius:4px">My Timesheets</a>
</div>

<br/>

<h3>Please follow the following steps for submitting your timesheet via SQEMS system. </h3>
<ul>
    <li>If you don't have any account yet at your SQMS,
    You will be receiving an email notification from SQEMS system to your personal email address for system registration &
    activation.</li>
    <li>You are required to fill in all the provided boxes with relevant information accurately to avoid timesheet rejection.</li>
    <li>Please ensure your timesheet is submitted in the following format :</li>
        <ul>
        <li>+ Please ensure the timesheet format is in PDF format prior uploading it into system.</li>
        <li>+ Email approval from Project Manager / Client can be screenshot and attached in PDF format as well.</li>
        <li>+ Upload correctlyin SQEMS and & Submit to HR for review and approval.</li>
        </ul>
    </ul>
    <li>If you face any challenges in SQEMS System registration/timesheet uploading, kindly screenshot the error message and
    email it to timesheet@skillquotient.net</li>
</ul>
<br/>
<br/>
Kind regards,<br/>
SQMS Admin`;
