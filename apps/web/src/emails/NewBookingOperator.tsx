import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Hr,
  Button,
} from "@react-email/components";

type Props = {
  operator_prenom: string;
  client_prenom: string;
  client_nom: string;
  client_telephone: string;
  depart_adresse: string;
  arrivee_adresse: string;
  date_aller: string;
  vehicle_nom: string;
  tarif_total: number;
  devise: string;
  dashboard_url: string;
};

export default function NewBookingOperator({
  operator_prenom,
  client_prenom,
  client_nom,
  client_telephone,
  depart_adresse,
  arrivee_adresse,
  date_aller,
  vehicle_nom,
  tarif_total,
  devise,
  dashboard_url,
}: Props) {
  return (
    <Html lang="fr">
      <Head />
      <Body
        style={{
          backgroundColor: "#f8fafc",
          fontFamily: "Inter, Arial, sans-serif",
          margin: 0,
          padding: 0,
        }}
      >
        <Container
          style={{
            maxWidth: "600px",
            margin: "32px auto",
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            overflow: "hidden",
          }}
        >
          <Section style={{ backgroundColor: "#2563EB", padding: "24px 32px" }}>
            <Text
              style={{
                color: "#ffffff",
                fontSize: "18px",
                fontWeight: "bold",
                margin: 0,
              }}
            >
              Nouvelle réservation reçue
            </Text>
          </Section>

          <Section style={{ padding: "28px 32px" }}>
            <Text style={{ fontSize: "15px", color: "#1e293b", margin: "0 0 20px" }}>
              Bonjour <strong>{operator_prenom}</strong>,
            </Text>
            <Text style={{ fontSize: "14px", color: "#64748b", margin: "0 0 20px" }}>
              Une nouvelle réservation vient d'être effectuée sur votre widget :
            </Text>

            <Section
              style={{
                backgroundColor: "#f8fafc",
                borderRadius: "8px",
                padding: "20px",
                marginBottom: "24px",
              }}
            >
              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                Client
              </Text>
              <Text
                style={{
                  fontSize: "14px",
                  color: "#1e293b",
                  fontWeight: "bold",
                  margin: "0 0 12px",
                }}
              >
                {client_prenom} {client_nom}
              </Text>

              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                Téléphone
              </Text>
              <Text style={{ fontSize: "14px", color: "#1e293b", margin: "0 0 12px" }}>
                {client_telephone}
              </Text>

              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                Véhicule
              </Text>
              <Text style={{ fontSize: "14px", color: "#1e293b", margin: "0 0 12px" }}>
                {vehicle_nom}
              </Text>

              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                Départ
              </Text>
              <Text style={{ fontSize: "14px", color: "#1e293b", margin: "0 0 12px" }}>
                {depart_adresse}
              </Text>

              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                Arrivée
              </Text>
              <Text style={{ fontSize: "14px", color: "#1e293b", margin: "0 0 12px" }}>
                {arrivee_adresse}
              </Text>

              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                Date
              </Text>
              <Text style={{ fontSize: "14px", color: "#1e293b", margin: "0 0 12px" }}>
                {date_aller}
              </Text>

              <Hr style={{ borderColor: "#e2e8f0", margin: "12px 0" }} />

              <Text style={{ fontSize: "12px", color: "#64748b", margin: "0 0 2px" }}>
                Montant
              </Text>
              <Text
                style={{
                  fontSize: "20px",
                  color: "#2563EB",
                  fontWeight: "bold",
                  margin: 0,
                }}
              >
                {tarif_total.toLocaleString("fr-FR")} {devise}
              </Text>
            </Section>

            <Button
              href={dashboard_url}
              style={{
                backgroundColor: "#2563EB",
                color: "#ffffff",
                padding: "12px 24px",
                borderRadius: "8px",
                fontSize: "14px",
                fontWeight: "bold",
                textDecoration: "none",
                display: "inline-block",
              }}
            >
              Voir dans le dashboard
            </Button>
          </Section>

          <Section style={{ backgroundColor: "#f1f5f9", padding: "16px 32px" }}>
            <Text
              style={{
                fontSize: "11px",
                color: "#94a3b8",
                textAlign: "center",
                margin: 0,
              }}
            >
              Tobi Drive — Gérez votre flotte, publiez vos services, partout dans le monde.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
