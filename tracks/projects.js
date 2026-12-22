export const user = 'MezonQuark47';

// Newest first, and always eight of them: the tree folds in pairs, and both films are drawn for it.
export const contracts = [
  {
    app: 'Ballast', chain: 'Pharos Atlantic', date: '2026-12-22', block: 35353752,
    address: '0x481c93a30eba1c9fa7ff6e001de40a4342f394a6',
    explorer: 'https://atlantic.pharosscan.xyz/address/0x481c93a30eba1c9fa7ff6e001de40a4342f394a6',
  },
  {
    app: 'Hushcurve', part: 'swaps', chain: 'Starknet Sepolia', date: '2026-12-15', block: 19699185,
    address: '0x05fceed49562fd10b234dc71beccaba613157749cc9e49764214087a8e95a8c8',
    explorer: 'https://sepolia.voyager.online/contract/0x05fceed49562fd10b234dc71beccaba613157749cc9e49764214087a8e95a8c8',
  },
  {
    app: 'Hushcurve', chain: 'Starknet Sepolia', date: '2026-12-15', block: 19699169,
    address: '0x00464dc3c0985c1da9db06133630fe8560ac01639206c0fbee5bfe23bb26b18a',
    explorer: 'https://sepolia.voyager.online/contract/0x00464dc3c0985c1da9db06133630fe8560ac01639206c0fbee5bfe23bb26b18a',
  },
  {
    app: 'Patinaa', chain: 'Thru betanet', date: '2026-12-11', block: 5672545,
    address: 'tag4KEg5EFpjiRDJ_QVCAu9EuY6scpvOHsUbxr-c8AkXCp',
    explorer: 'https://scan.thru.org/address/tag4KEg5EFpjiRDJ_QVCAu9EuY6scpvOHsUbxr-c8AkXCp?network=betanet',
  },
  {
    app: 'Maybee', chain: 'Solana devnet', date: '2026-12-07', block: 530619969,
    address: '6Xj8LgtBeTzALR5pABgjBiqdFNhi8pRf5bkva6CGEsWA',
    explorer: 'https://explorer.solana.com/address/6Xj8LgtBeTzALR5pABgjBiqdFNhi8pRf5bkva6CGEsWA?cluster=devnet',
  },
  {
    app: 'Ciphervale', chain: 'Ethereum Sepolia', date: '2026-12-06', block: 12284951,
    address: '0x7184051B0E9adfC74A6E1BA6F8bF37bAA1895AF9',
    explorer: 'https://sepolia.etherscan.io/address/0x7184051B0E9adfC74A6E1BA6F8bF37bAA1895AF9#code',
  },
  {
    app: 'Veiling', chain: 'Solana devnet', date: '2026-10-29', block: 516519464,
    address: 'CjUVaVK3jF9o4EehHWtB13TGg9SPXBWKGBepmZHwyLK2',
    explorer: 'https://explorer.solana.com/address/CjUVaVK3jF9o4EehHWtB13TGg9SPXBWKGBepmZHwyLK2?cluster=devnet',
  },
  {
    app: 'ShadowTip', chain: 'Aleo testnet', date: '2026-01-27', block: 14048377,
    address: 'shadow_tip_v1.aleo',
    explorer: 'https://testnet.explorer.provable.com/program/shadow_tip_v1.aleo',
  },
];

export const secrets = [
  {
    scene: 'hushcurve', name: 'Hushcurve', repo: 'hushcurve', site: 'hushcurve.xyz',
    how: 'Zero knowledge', made: 'Cairo on Starknet',
    about: 'Token launches where the trades are public and the traders are not. Private orders come through a zero knowledge pool, so the contract cannot ask who paid. It counts its own balance instead.',
  },
  {
    scene: 'ciphervale', name: 'Ciphervale', repo: 'CipherVale', site: 'ciphervale.vercel.app',
    how: 'Homomorphic encryption', made: 'Solidity on Ethereum',
    about: 'A village game of hidden roles. At night everyone sends the same transaction and gets the same encrypted work done, so the chain cannot give the killers away.',
  },
  {
    scene: 'veiling', name: 'Veiling', repo: 'Veiling',
    how: 'Multiparty computation', made: 'Rust on Solana',
    about: 'Sealed bid auctions. The price is found one bit at a time while the bids stay encrypted, and every winner pays the same.',
  },
];

export const promises = [
  {
    scene: 'ballast', name: 'Ballast', repo: 'ballast', made: 'Solidity on Pharos',
    about: 'An AI treasurer for company cash. It pays the bills and writes down why, and the contract gives it no way to send the money anywhere else.',
  },
  {
    scene: 'patinaa', name: 'Patinaa', repo: 'patinaa', site: 'patinaa.xyz', made: 'C on Thru',
    about: 'An NFT market. Buyers sign for one exact price, so if it changes on the way the sale fails instead of charging something else.',
  },
  {
    scene: 'maybee', name: 'Maybee', repo: 'maybee', site: 'maybeee.vercel.app', made: 'Rust on Solana',
    about: 'A prediction game where kids learn probability. Parents set the limits and the program holds to them, so past bedtime the answer is no.',
  },
  {
    scene: 'orvane', name: 'Orvane', repo: 'Orvane', site: 'orvane.work', made: 'Daml on Canton',
    about: 'Token swaps that work out the price again right before you sign. If you would get less than agreed, nothing leaves your wallet.',
  },
];

export const languages = [
  { language: 'Rust', chains: 'Solana' },
  { language: 'Solidity', chains: 'Ethereum, Pharos' },
  { language: 'Cairo', chains: 'Starknet' },
  { language: 'Daml', chains: 'Canton' },
  { language: 'C', chains: 'Thru' },
  { language: 'Leo', chains: 'Aleo' },
];
