import React from 'react';
import { StyleSheet, View, ViewStyle, StyleProp } from 'react-native';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'glass' | 'solid' | 'glow';
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  variant = 'glass',
}) => {
  return (
    <View style={[styles.card, cardStyles[variant], style]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
});

const cardStyles = StyleSheet.create({
  glass: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  solid: {
    backgroundColor: '#160E2A',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.15)',
  },
  glow: {
    backgroundColor: 'rgba(124, 58, 237, 0.06)',
    borderWidth: 1.5,
    borderColor: 'rgba(124, 58, 237, 0.25)',
  },
});

export default Card;
