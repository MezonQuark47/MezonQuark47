export const user = 'MezonQuark47';

export const projects = [
  {
    scene: 'hushcurve', name: 'Hushcurve', repo: 'hushcurve', site: 'hushcurve.xyz',
    about: 'Token launches on Starknet where the trades are public and the traders are not.',
    made: 'Cairo on Starknet Sepolia',
  },
  {
    scene: 'ciphervale', name: 'Ciphervale', repo: 'CipherVale', site: 'ciphervale.vercel.app',
    about: 'A village game of hidden roles. Nobody knows who the killers are, and that includes me.',
    made: 'Solidity and FHE on Sepolia',
  },
  {
    scene: 'veiling', name: 'Veiling', repo: 'Veiling',
    about: 'Sealed bid auctions on Solana. The bids stay encrypted and every winner pays the same price.',
    made: 'Rust and MPC on Solana devnet',
  },
  {
    scene: 'patinaa', name: 'Patinaa', repo: 'patinaa', site: 'patinaa.xyz',
    about: 'An NFT market on Thru. Listings, offers, auctions and drops, all settled by one program in C.',
    made: 'C on Thru betanet',
  },
  {
    scene: 'ballast', name: 'Ballast', repo: 'ballast',
    about: 'An AI treasurer for company cash. It pays the bills, writes down why, and has no way to send the money anywhere else.',
    made: 'Solidity on Pharos testnet',
  },
  {
    scene: 'maybee', name: 'Maybee', repo: 'maybee', site: 'maybeee.vercel.app',
    about: 'A prediction game where kids learn probability. Points only, and parents set the rules on chain.',
    made: 'Rust on Solana devnet',
  },
  {
    scene: 'orvane', name: 'Orvane', repo: 'Orvane', site: 'orvane.work',
    about: 'Swap any Canton token from your own wallet, priced and checked before you sign.',
    made: 'Daml on Canton DevNet',
  },
];

export const flavors = [
  { flavor: 'up', language: 'Rust', used: 'Veiling, Maybee' },
  { flavor: 'down', language: 'Solidity', used: 'Ciphervale, Ballast' },
  { flavor: 'charm', language: 'Cairo', used: 'Hushcurve' },
  { flavor: 'strange', language: 'Daml', used: 'Orvane' },
  { flavor: 'top', language: 'C', used: 'Patinaa' },
  { flavor: 'bottom', language: 'Leo', used: 'ShadowTip' },
];
