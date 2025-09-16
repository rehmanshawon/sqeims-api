
export const WEEKLY_EMAIL_NOTIFICATION_TEMPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Daily Summary</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px;">
    <table align="center" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; padding: 20px; border-radius: 8px;">
        <tr>
            <td align="center">
                <img src="https://smarteis-dev.azurewebsites.net/smarteis-logo.png" alt="SMARTeIS Logo" width="200px" style="display: block; margin-bottom: 20px;" />
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; color: #504C4C; text-align: left;">
                Greetings from SMARTeIS,<br><br>
                Here is weekly summary of your e-Invoices progress.
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; font-weight: 700; color: #504C4C; text-align: left; padding-top: 20px;">
                WEEKLY SUMMARY FOR #_date_#
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; font-weight: 700; color: #504C4C; text-align: left; padding-top:20px;">
                #_clientName_#
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; font-weight: 700; color: #504C4C; text-align: left; padding-bottom: 20px;padding-top:20px;">
                #_clientEntityName_#
            </td>
        </tr>
        
        <!-- Reports Section -->
        <tr>
            <td align="center" style="padding: 10px 0;">
                <table width="100%" cellpadding="5" cellspacing="10" style="border-collapse: separate;">
                    
                    <!-- Status Rows -->
                    <tr>
                        <td colspan="4" style="background-color: #d4c4e7; padding: 10px; border-radius: 8px; text-align: center; color: #744299; font-size: 14px; margin-bottom: 10px;">
                            <strong>Total received</strong><br>
                            <span style="font-size: 20px;">#_receivedCount_#</span>
                        </td>
                    </tr>
                    
                 
                    <tr>

                        <td style="background-color: #77E4C7; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Validated</strong><br>
                            <span style="color: #504C4C;font-weight:bold;">#_validatedCount_#</span>
                        </td>
                        <td style="background-color: #744299; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Accepted</strong><br>
                            <span style="font-weight:bold;">#_acceptedCount_#</span>
                        </td>
                        <td style="background-color: #504C4C; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Cancelled</strong><br>
                            <span style="font-weight:bold;">#_cancelledCount_#</span>
                        </td>

                    </tr>
                    
          
                    <tr>
                       
                        <td style="background-color: #FF9900; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Failed</strong><br>
                            <span style="font-weight:bold;">#_failedCount_#</span>
                        </td>
                 
                        <td style="background-color: #888888; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Rejected</strong><br>
                            <span style="font-weight:bold;">#_rejectedCount_#</span>
                        </td>
                        <td style="background-color: #F6514D; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Invalid</strong><br>
                            <span style="font-weight:bold;">#_invalidCount_#</span>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
        
         <!-- Message Section -->
        <tr>
            <td style="font-size: 14px; color: #504C4C; text-align: justify; padding-top: 20px;">
                If you need additional reports with various filters and diagrams, please use the link below
            </td>
        </tr>
        <tr style="display:block;">
            <td style="font-size: 14px; color: #504C4C; text-align: justify; padding-right: 10px;padding-top:15px;">
                <a href="#_frontendUrl_#/einvoices?page=1&limit=8&filter.issueDate=%24btw%3A#_startDate_#%2C#_endDate_#&filter.department.id=#_departmentID_#"
                class="link-div-a">

                <svg width="17" height="18" viewBox="0 0 17 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path fill-rule="evenodd" clip-rule="evenodd"
                        d="M16.5 17.549L13.8333 15.7713L11.1667 17.549L8.5 15.7713L5.83333 17.549L3.16667 15.7713L0.5 17.549V0.660156H16.5V17.549ZM3.0191 4.22027C3.0191 3.66798 3.46681 3.22027 4.0191 3.22027H12.9805C13.5328 3.22027 13.9805 3.66798 13.9805 4.22027C13.9805 4.77255 13.5328 5.22027 12.9805 5.22027H4.0191C3.46681 5.22027 3.0191 4.77255 3.0191 4.22027ZM4.0191 6.71571C3.46681 6.71571 3.0191 7.16343 3.0191 7.71571C3.0191 8.268 3.46681 8.71571 4.0191 8.71571H12.9805C13.5328 8.71571 13.9805 8.268 13.9805 7.71571C13.9805 7.16343 13.5328 6.71571 12.9805 6.71571H4.0191Z"
                        fill="#828282" />
                </svg>
                E-Invoice List</a>
            </td>

            <td style="font-size: 14px; color: #504C4C; text-align: justify; padding-top: 15px;">
                <a href="#_frontendUrl_#/dashboard" class="link-div-a">
                <svg width="17" height="17" viewBox="0 0 17 17" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                        d="M1.38889 8.99436H6.72222C7.21111 8.99436 7.61111 8.59436 7.61111 8.10547V0.994358C7.61111 0.505469 7.21111 0.105469 6.72222 0.105469H1.38889C0.9 0.105469 0.5 0.505469 0.5 0.994358V8.10547C0.5 8.59436 0.9 8.99436 1.38889 8.99436ZM1.38889 16.1055H6.72222C7.21111 16.1055 7.61111 15.7055 7.61111 15.2166V11.661C7.61111 11.1721 7.21111 10.7721 6.72222 10.7721H1.38889C0.9 10.7721 0.5 11.1721 0.5 11.661V15.2166C0.5 15.7055 0.9 16.1055 1.38889 16.1055ZM10.2778 16.1055H15.6111C16.1 16.1055 16.5 15.7055 16.5 15.2166V8.10547C16.5 7.61658 16.1 7.21658 15.6111 7.21658H10.2778C9.78889 7.21658 9.38889 7.61658 9.38889 8.10547V15.2166C9.38889 15.7055 9.78889 16.1055 10.2778 16.1055ZM9.38889 0.994358V4.54991C9.38889 5.0388 9.78889 5.4388 10.2778 5.4388H15.6111C16.1 5.4388 16.5 5.0388 16.5 4.54991V0.994358C16.5 0.505469 16.1 0.105469 15.6111 0.105469H10.2778C9.78889 0.105469 9.38889 0.505469 9.38889 0.994358Z"
                        fill="#828282" />
                </svg>

                Dashboard</a>
            </td>
        </tr>

        <!-- Footer Section -->
        <tr>
            <td style="font-size: 14px; color: #504C4C; text-align: left; padding-top: 20px;">
                This notification was sent to you as a user of the SMARTeIS platform. If you believe you received this email in error, please contact our system administrator at 
                <a href="mailto:systemadmin@smarteis.com" style="color: #007bff;">systemadmin@smarteis.com</a>.
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; color: #504C4C; text-align: left; padding-top: 20px;">
                Best regards,<br>
                <img src="https://smarteis-dev.azurewebsites.net/smarteis-logo.png" alt="SMARTeIS Logo" width="88px" style="display: inline-block; margin-top: 7px;" /> team
            </td>
        </tr>
    </table>
</body>
</html>`

