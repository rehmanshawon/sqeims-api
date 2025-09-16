export const TEMPLATE_FORGET_PASS = `Hello <strong>#_NAME_#</strong>,<br>
<p>You're receiving this email because you requested a password reset for your user account #_EMAIL_# at <a href="#_SITE_URL_#">SQMS</a>.
Please click on the reset password button below to reset your password: </p>
<div style="text-align:center">
<a href="#_SITE_URL_#/user/reset-password/#_TOKEN_#" style="padding:5px 5px; background-color:#237964; color:#ffffff; border-redius:4px">Reset Password</a>
</div>
<p><strong>Note:</strong> If you did not request for password reset, please ignore this email.</p>
<br>
Kind regards,<br>
SQMS Admin
`;
