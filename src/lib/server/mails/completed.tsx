import { BaseMail, MailDetails, MailText } from "./base";

export default function ServiceCompletedMail(props: {
  userName: string;
  serviceName: string;
  serviceProvider: string;
  orderNumber: string;
  completionDate: string;
}) {
  return (
    <BaseMail title={"Service Completed"} titleColor={"#27ae60"} greeting={`Hello ${props.userName},`}>
      <MailText>Your service is complete.</MailText>
      <MailDetails
        title={"Order Details"}
        backgroundColor={"#d5f4e6"}
        borderColor={"#00b894"}
        details={{
          Service: props.serviceName,
          Provider: props.serviceProvider,
          "Order Number": props.orderNumber,
          "Completion Date": props.completionDate,
        }}
      />
      <MailText>Everything the provider delivered is in your dashboard.</MailText>
    </BaseMail>
  );
}
