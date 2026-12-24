import { BaseMail, MailDetails, MailText } from "./base";

export default function ServiceOrderedUserMail(props: {
  userName: string;
  serviceName: string;
  serviceProvider: string;
  orderDate: string;
  orderNumber: string;
  amount: string;
}) {
  return (
    <BaseMail title={"Service Order Received"} greeting={`Hello ${props.userName},`}>
      <MailText>We received your order.</MailText>
      <MailDetails
        title={"Order Details"}
        backgroundColor={"#ecf0f1"}
        details={{
          Service: props.serviceName,
          Provider: props.serviceProvider,
          "Order Number": props.orderNumber,
          "Order Date": props.orderDate,
          Amount: props.amount,
        }}
      />
      <MailText>
        The provider will contact you with the next steps. You can follow the order in your dashboard.
      </MailText>
    </BaseMail>
  );
}
