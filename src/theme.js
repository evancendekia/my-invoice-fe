import { createTheme } from '@mantine/core';

export const theme = createTheme({
  primaryColor: 'brand',
  primaryShade: 6,
  colors: {
    brand: ['#e5f6fb','#c9ebf5','#a3dcee','#7ccce6','#4fb9dc','#33accd','#219ebc','#1a87a1','#146f85','#0d566a'],
    navy:  ['#e6eef2','#c2d4de','#9bb8c8','#6f98af','#477a96','#2a6180','#134d6b','#0a3f59','#023047','#01202f'],
    sun:   ['#fff8e1','#fff1cc','#ffe499','#ffd666','#ffc933','#ffbf1a','#ffb703','#e3a200','#b88300','#7a5200'],
  },
});

export const statusColor = {
  UNPAID: 'sun',
  OVERDUE: 'red',
  PAID: 'green',
  CANCELLED: 'gray',
};

// Navy text and headings in the app (light mode only).
export const cssVariablesResolver = () => ({
  variables: {},
  light: {
    '--mantine-color-text': '#023047',
    '--mantine-color-body': '#f5f9fb',
  },
  dark: {},
});
