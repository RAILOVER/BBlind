import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@/ui/Icons';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { colors } from '@/ui/theme';

const documents: Record<string, { title: string; sections: { heading: string; body: string }[] }> = {
  cgu: {
    title: 'Conditions d’utilisation',
    sections: [
      {
        heading: 'Accès au service',
        body: 'BBlind est réservé aux personnes âgées de 18 ans ou plus. En créant un compte, tu confirmes remplir cette condition et fournir des informations exactes.',
      },
      {
        heading: 'Rencontres respectueuses',
        body: 'Tu t’engages à respecter les autres membres, à ne pas harceler, menacer ou usurper leur identité, et à ne pas publier de contenu sexuel ou illégal.',
      },
      {
        heading: 'Photos et reveal',
        body: 'Tes photos restent privées. Elles ne sont visibles qu’après un reveal mutuel ou l’utilisation d’un crédit prévu à cet effet. N’envoie que des images que tu as le droit de partager.',
      },
      {
        heading: 'Modération',
        body: 'Tu peux signaler ou bloquer une personne à tout moment. BBlind peut limiter ou suspendre un compte qui enfreint ces règles.',
      },
      {
        heading: 'Contact',
        body: 'Pour toute question relative au service, écris-nous à contact@bblind.app.',
      },
    ],
  },
  confidentialite: {
    title: 'Confidentialité',
    sections: [
      {
        heading: 'Les données que nous utilisons',
        body: 'Nous traitons les informations de ton profil, les messages nécessaires au fonctionnement des conversations, tes préférences d’avatar et les photos que tu choisis d’ajouter.',
      },
      {
        heading: 'Photos privées',
        body: 'Les photos sont stockées dans un espace privé. Les autres membres ne peuvent les voir qu’après les conditions de reveal prévues dans l’application. Les liens d’accès sont temporaires.',
      },
      {
        heading: 'Sécurité et modération',
        body: 'Les signalements et messages associés peuvent être examinés par une équipe autorisée afin de prévenir les abus et protéger les membres.',
      },
      {
        heading: 'Tes choix',
        body: 'Tu peux supprimer tes photos, bloquer des membres ou demander la suppression de ton compte depuis ton profil.',
      },
      {
        heading: 'Contact',
        body: 'Pour toute question sur tes données, contacte contact@bblind.app.',
      },
    ],
  },
  regles: {
    title: 'Règles de la communauté',
    sections: [
      {
        heading: 'Respect',
        body: 'Sois bienveillant·e. Les insultes, menaces, pressions et comportements répétés non désirés ne sont pas acceptés.',
      },
      {
        heading: 'Aucun contenu sexuel',
        body: 'BBlind est un espace de conversation, pas de contenu sexuel explicite. N’envoie pas de messages ou de photos à caractère sexuel.',
      },
      {
        heading: 'Protège tes informations',
        body: 'Ne partage pas d’adresse, de numéro de téléphone, de lieu de travail ou d’autres informations personnelles dès le premier message.',
      },
      {
        heading: 'Signale ce qui cloche',
        body: 'Utilise le menu de conversation pour signaler ou bloquer une personne si quelque chose te met mal à l’aise.',
      },
      {
        heading: 'Une question ?',
        body: 'Écris-nous à contact@bblind.app.',
      },
    ],
  },
};

export default function LegalDocumentScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const document = documents[doc] ?? documents.cgu;

  return (
    <Screen contentStyle={styles.content}>
      <Pressable onPress={() => router.back()} style={styles.back}>
        <Icon name="back" />
      </Pressable>
      <Text variant="caption" color={colors.muted}>BBlind</Text>
      <Text variant="title" style={styles.title}>{document.title}</Text>
      <Text variant="caption" color={colors.muted} style={styles.updated}>
        Dernière mise à jour : décembre 2026
      </Text>
      {document.sections.map((section) => (
        <View key={section.heading} style={styles.section}>
          <Text variant="heading">{section.heading}</Text>
          <Text variant="body" color={colors.muted} style={styles.body}>{section.body}</Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 16,
  },
  back: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.surface,
    marginBottom: 22,
  },
  title: {
    marginTop: 7,
  },
  updated: {
    marginTop: 8,
  },
  section: {
    marginTop: 26,
  },
  body: {
    marginTop: 8,
  },
});
