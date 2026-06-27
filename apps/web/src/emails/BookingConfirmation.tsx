import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Hr,
} from "@react-email/components";

type Props = {
  client_prenom: string;
  depart_adresse: string;
  arrivee_adresse: string;
  date_aller: string;
  vehicle_nom: string;
  tarif_total: number;
  devise: string;
  driver_nom?: string;
  driver_telephone?: string;
  operator_nom: string;
};

export default function BookingConfirmation({
  client_prenom,
  depart_adresse,
  arrivee_adresse,
  date_aller,
  vehicle_nom,
  tarif_total,
  devise,
  driver_nom,
  driver_telephone,
  operator_nom,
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
          <Section style={{ backgroundColor: "#2563EB", padding: "28px 32px" }}>
            <Text
              style={{
                color: "#ffffff",
                fontSize: "22px",
                fontWeight: "bold",
                margin: 0,
              }}
            >
              Tobi Drive
            </Text>
            <Text style={{ color: "#bfdbfe", fontSize: "13px", margin: "6px 0 0" }}>
              Votre réservation est confirmée ✓
            </Text>
          </Section>

          <Section style={{ padding: "32px" }}>
            <Text style={{ fontSize: "15px", color: "#1e293b", margin: "0 0 6px" }}>
              Bonjour <strong>{client_prenom}</strong>,
            </Text>
            <Text style={{ fontSize: "14px", color: "#64748b", margin: "0 0 24px" }}>
              Votre réservation a bien été confirmée. Voici le récapitulatif :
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
                Véhicule
              </Text>
              <Text
                style={{
                  fontSize: "14px",
                  color: "#1e293b",
                  fontWeight: "bold",
                  margin: "0 0 12px",
                }}
              >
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

            {driver_nom && (
              <Section
                style={{
                  backgroundColor: "#eff6ff",
                  borderRadius: "8px",
                  padding: "16px",
                  marginBottom: "24px",
                }}
              >
                <Text
                  style={{
                    fontSize: "12px",
                    color: "#1e40af",
                    fontWeight: "bold",
                    margin: "0 0 4px",
                  }}
                >
                  Votre chauffeur
                </Text>
                <Text style={{ fontSize: "14px", color: "#1e293b", margin: "0 0 4px" }}>
                  {driver_nom}
                </Text>
                {driver_telephone && (
                  <Text style={{ fontSize: "14px", color: "#2563EB", margin: 0 }}>
                    {driver_telephone}
                  </Text>
                )}
              </Section>
            )}

            <Text style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
              Opérateur : <strong style={{ color: "#1e293b" }}>{operator_nom}</strong>
            </Text>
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
