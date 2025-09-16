export const INVOICE_FAILED =`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {
            font-family: Arial, sans-serif;
            background-color: #f4f4f4;
            margin: 0;
            padding: 20px;
        }
        .container {
            background-color: #fff;
            border: 1px solid #ddd;
            border-radius: 5px;
            max-width: 600px;
            margin: auto;
            padding: 20px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        h2 {
            color: #d9534f;
            font-size: 24px;
            margin-bottom: 10px;
        }
        p {
            font-size: 16px;
            color: #333;
            line-height: 1.6;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        td {
            padding: 10px;
            vertical-align: top;
            border-bottom: 1px solid #ddd;
        }
        td:first-child {
            font-weight: bold;
            color: #555;
            width: 150px;
        }
        .support {
            font-size: 18px;
            color: #31708f;
        }
        .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            text-align: center;
            font-size: 14px;
            color: #777;
        }
        .invoice-link {
            color: #007bff;
            text-decoration: none;
        }
    </style>
</head>
<body>
    <div class="container">
        <img src="https://smarteis-dev.azurewebsites.net/smarteis-logo.png" alt="SMARTeIS Logo" width="200px" style="display: block; margin-bottom:2rem;" /> 
        <p>Hello Team,</p>
        <h2>Invoice Processing Failed</h2>
        <p>We regret to inform you that your recent invoice submission encountered an error and could not be processed. Below are the details:</p>
        <table>
            <tr>
                <td>EInvoice No :</td>
                <td><a href="#_LINK_#" class="invoice-link" target="_blank">#_INVOICE_NO_#</a></td>
            </tr>
            <tr><td>Error Message :</td><td>#_ERROR_MESSAGE_#</td></tr>
        </table>
        <p>We recommend reviewing the invoice details and making any necessary corrections. You can resubmit the invoice after resolving the issue.</p>
        <h4 class="support">If you need assistance, please contact our support team.</h4>
        <div class="footer">
             <p style="font-size: 14px; color: #504C4C; text-align: left;">
            Best regards,<br>
            <img src="https://smarteis-dev.azurewebsites.net/smarteis-logo.png" alt="SMARTeIS Logo" width="88px" style="display: inline-block;margin-top:.7rem;" /> team
        </p>
        </div>
    </div>
</body>
</html>
`