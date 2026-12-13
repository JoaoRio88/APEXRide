import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, gradients } from '@/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Medalhão ilustrado (anel dourado e centro creme). Por conquistar fica cinzento com cadeado. */
export function BadgeMedal({ icon, earned, size = 104 }: { icon: string; earned: boolean; size?: number }) {
  const inner = size - 10;
  return (
    <View
      style={[
        styles.outer,
        { width: size, height: size, borderRadius: size / 2 },
        !earned && styles.outerLocked,
      ]}
    >
      <View style={[styles.medal, { borderRadius: inner / 2 }, !earned && styles.medalLocked]}>
        <MaterialCommunityIcons name={icon as IconName} size={Math.round(size * 0.44)} color={earned ? '#7A3B12' : '#6B6F77'} />
      </View>
      <View style={[styles.corner, { backgroundColor: earned ? colors.success : '#3A3F47' }]}>
        <Ionicons name={earned ? 'checkmark' : 'lock-closed'} size={13} color="#fff" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    padding: 5,
    backgroundImage: 'linear-gradient(135deg, #F7D58B 0%, #C98B2E 50%, #8A5A17 100%)',
    backgroundColor: '#C98B2E',
    boxShadow: '0px 6px 18px rgba(201,139,46,0.35)',
  },
  outerLocked: { backgroundImage: 'linear-gradient(135deg, #4A4F57 0%, #33373E 100%)', backgroundColor: '#3A3F47', boxShadow: 'none' },
  medal: {
    flex: 1,
    backgroundImage: gradients.medal,
    backgroundColor: '#F0E2C4',
    borderWidth: 2,
    borderColor: 'rgba(122,59,18,0.35)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalLocked: { backgroundImage: 'none', backgroundColor: '#23272D', borderColor: 'rgba(255,255,255,0.12)' },
  corner: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
