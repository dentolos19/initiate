import { BaseMail, MailDetails, MailText } from "./base";

export default function ServiceConfirmedMail(props: {
  userName: string;
  serviceName: string;
  serviceProvider: string;
  orderNumber: string;
  startDate: string;
}) {
  return (
    <BaseMail title={"Service Confirmed"} titleColor={"#27ae60"} greeting={`Hello ${props.userName},`}>
      <MailText>Your service is confirmed and ready to begin.</MailText>
      <MailDetails
        title={"Order Details"}
        backgroundColor={"#d5f4e6"}
        borderColor={"#00b894"}
        details={{
          Service: props.serviceName,
          Provider: props.serviceProvider,
          "Order Number": props.orderNumber,
          "Start Date": props.startDate,
        }}
      />
      <MailText>
        The provider will contact you with the next steps. You can follow the progress in your dashboard.
      </MailText>
    </BaseMail>
  );
}
