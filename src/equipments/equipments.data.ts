export type EquipmentSeedItem = {
  id: number;
  name: string;
  type: 'camera' | 'laptop' | 'sensor' | 'projector';
  status: 'available' | 'borrowed' | 'repair';
  pricePerDay: number;
  year: number;
  stock: number;
};

export const equipments: EquipmentSeedItem[] = [
  {
    id: 1,
    name: 'Canon EOS R6',
    type: 'camera',
    status: 'available',
    pricePerDay: 1200,
    year: 2565,
    stock: 2,
  },
  {
    id: 2,
    name: 'MacBook Pro 14',
    type: 'laptop',
    status: 'borrowed',
    pricePerDay: 1500,
    year: 2566,
    stock: 1,
  },
  {
    id: 3,
    name: 'Epson EB-X51',
    type: 'projector',
    status: 'repair',
    pricePerDay: 0,
    year: 2564,
    stock: 0,
  },
  {
    id: 4,
    name: 'Ultrasonic Sensor HC-SR04',
    type: 'sensor',
    status: 'available',
    pricePerDay: 50,
    year: 2563,
    stock: 0,
  },
];