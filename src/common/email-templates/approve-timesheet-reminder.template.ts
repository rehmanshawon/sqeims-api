// <h2>A polite reminder message stating that the timesheet approval deadline is approaching.
export const TEMPLATE_TIMESHEET_APPROVE_REMINDER = `Hello <strong>#_NAME_#</strong>,<br>
<h2>You have pending time sheets awaiting review/approval</h2>
<br/>
<p>Here is the details as follows</p>
<table>
    <tr><td><span style="font-weight:bold">Employee ID :</span></td><td>#_EMPLOYEE_ID_#</td></tr>
    <tr><td><span style="font-weight:bold">Employee Name :</span></td><td>#_NAME_#</td></tr>
    <tr><td><span style="font-weight:bold">Work Order ID :</span></td><td>#_WORKORDER_ID_#</td></tr>
    <tr><td><span style="font-weight:bold">Timesheet ID :</span></td><td>#_TIMESHEET_ID_#</td></tr>
</table>
<br/>
<br/>
<p>Please click the link below to login to your SQMS account for more details</p>
<br/>
<div style="text-align:center"> 
    <a href="#_SITE_URL_#/timesheet/approval" style="padding:5px 5px; color:#237964; border-redius:4px">Approve this Timesheet</a>
</div>

<br/>

<h3>Note: If you are unable not perform this request, don't hesitate to get in touch with your Skill Quotient HR.</h3>

<br/>
<br/>
Kind regards,<br/>
SQMS Admin`;
