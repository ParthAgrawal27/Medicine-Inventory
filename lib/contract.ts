export const CONTRACT_ADDRESS = "0xc50dd07ae5CdE4B1bFf213881b87180e22e34A9c";

// Extended ABI for access control with time-bound permissions
export const CONTRACT_ABI = [
	{ "inputs": [], "name": "CID", "outputs": [{ "internalType": "string", "name": "", "type": "string" }], "stateMutability": "view", "type": "function" },
	{ "inputs": [], "name": "retrieve", "outputs": [{ "internalType": "string", "name": "", "type": "string" }], "stateMutability": "view", "type": "function" },
	{ "inputs": [{ "internalType": "string", "name": "cid", "type": "string" }], "name": "store", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
	{ "inputs": [{"internalType":"address","name":"doctor","type":"address"},{"internalType":"string","name":"cid","type":"string"},{"internalType":"uint256","name":"expiresAt","type":"uint256"}], "name": "grantAccess", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
	{ "inputs": [{"internalType":"address","name":"doctor","type":"address"},{"internalType":"string","name":"cid","type":"string"}], "name": "revokeAccess", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
	{ "inputs": [{"internalType":"address","name":"patient","type":"address"},{"internalType":"string","name":"cid","type":"string"}], "name": "hasAccess", "outputs": [{"internalType":"bool","name":"","type":"bool"},{"internalType":"uint256","name":"expiresAt","type":"uint256"}], "stateMutability": "view", "type": "function" },
	{ "inputs": [{"internalType":"string","name":"cid","type":"string"}], "name": "requestAccess", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
	{ "anonymous": false, "inputs": [{"indexed": true, "internalType": "address", "name": "doctor", "type": "address" }, {"indexed": true, "internalType": "address", "name": "patient", "type": "address" }, {"indexed": false, "internalType": "string", "name": "cid", "type": "string" }, {"indexed": false, "internalType": "uint256", "name": "expiresAt", "type": "uint256" }], "name": "AccessGranted", "type": "event" },
	{ "anonymous": false, "inputs": [{"indexed": true, "internalType": "address", "name": "doctor", "type": "address" }, {"indexed": true, "internalType": "address", "name": "patient", "type": "address" }, {"indexed": false, "internalType": "string", "name": "cid", "type": "string" }], "name": "AccessRevoked", "type": "event" },
	{ "anonymous": false, "inputs": [{"indexed": true, "internalType": "address", "name": "doctor", "type": "address" }, {"indexed": true, "internalType": "address", "name": "patient", "type": "address" }, {"indexed": false, "internalType": "string", "name": "cid", "type": "string" }], "name": "AccessRequested", "type": "event" }
]

export const ACCESS_HELPERS = {
	functionNames: {
		store: "store",
		retrieve: "retrieve",
		grantAccess: "grantAccess",
		revokeAccess: "revokeAccess",
		hasAccess: "hasAccess",
		requestAccess: "requestAccess",
	},
};