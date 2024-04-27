const axios = require('axios');
const MurmurHash3 = require('murmurhash3js');
require('dotenv').config()

const API = 'https://discord.com/api/v10';
const token = process.env.TOKEN;
const timeout = process.env.TIMEOUT;

const {author, name, description} = require('./package.json');

const headers = {
    headers: {
        Authorization: `Bot ${token}`,
    },
};

async function createGuild(experiment) {
    const rangeMin = 0;
    const rangeMax = 100;
    console.log(`${experiment} target ranges: ${rangeMin}-${rangeMax}`);
    let tries = 0;
    while (true) {
        try {
            const res = await axios.post(`${API}/guilds`, { name: experiment }, headers);
            if (res.status === 201) {
                const guild = res.data;
                const guildId = guild.id;
                const bucket = MurmurHash3.x86.hash32(`${experiment}:${guildId}`) % 10000;

                if (rangeMax > bucket && bucket > rangeMin) {
                    console.log(`Server with ${experiment} found! ID: ${guildId}`);
                    const inviteCode = await createGuildInvite(guildId);
                    console.log(`Server invite: https://discord.gg/${inviteCode}`);
                    break;
                } else {
                    tries++;
                    console.log(`Attempt ${tries} [${guildId}; ${bucket}] failed, trying again in ${delaySecs} seconds.`);
                    await sleep();

                    await axios.delete(`${API}/guilds/${guildId}`, headers);
                }
            } else if (res.status === 401) {
                throw new Error("Invalid bot token");
            } else if (res.status === 429) {
                throw new Error(`Bot got ratelimited! ${res.data}`);
            } else {
                throw new Error(`Unknown error while creating a guild: ${res.status}`);
            }
        } catch (error) {
            throw new Error(`Error trying to create a new guild: ${error.message}`);
        }
    }
}

async function createGuildMultiple(experiments) {
    const delaySecs = 60;
    const rangeMin = 0;
    const rangeMax = 100;
    console.log(`${experiments} target ranges: ${rangeMin}-${rangeMax}`);
    let tries = 0;
    while (true) {
        try {
            const res = await axios.post(`${API}/guilds`, { name: 'dec-test' }, headers);
            let found = [];
            let buckets = [];
            if (res.status === 201) {
                const guild = res.data;
                const guildId = guild.id;
                experiments.forEach(experiment => {
                    const bucket = MurmurHash3.x86.hash32(`${experiment}:${guildId}`) % 10000;
                    if (rangeMax > bucket && bucket > rangeMin) {
                        buckets.push(bucket);
                        found.push(true);
                    }
                });
                console.log(experiments.length);
                if(found.filter(fnd => fnd.includes(true)).length === experiments.length){
                    console.log(`Server with ${experiments.join(", ")} found! Server ID: ${guildId}`);
                    const inviteCode = await createGuildInvite(guildId);
                    console.log(`Server invite: https://discord.gg/${inviteCode}`);
                    break;
                } else {
                    tries++;
                    console.log(`Attempt ${tries} [${guildId}; ${buckets.join(", ")}] failed, trying again in ${delaySecs} seconds.`);
                    await sleep();
                    await axios.delete(`${API}/guilds/${guildId}`, headers);
                }
            } else if (res.status === 401) {
                throw new Error("Invalid bot token");
            } else if (res.status === 429) {
                throw new Error(`Bot got ratelimited! ${res.data}`);
            } else {
                throw new Error(`Unknown error while creating a guild: ${res.status}`);
            }
        } catch (error) {
            throw new Error(`Error trying to create a new guild: ${error.message}`);
        }
    }
}

function checker(experiment, guildId){
    const rangeMin = 0;
    const rangeMax = 100;
    const bucket = MurmurHash3.x86.hash32(`${experiment}:${guildId}`) % 10000;
    return rangeMax > bucket && bucket > rangeMin;
}

async function createGuildInvite(guildId) {
    try {
        const channelsRes = await axios.get(
            `${API}/guilds/${guildId}/channels`,
            headers
        );
        const channels = channelsRes.data;
        const channel = channels.find((c) => c.type === 0);
        if (channel) {
            const channelId = channel.id;
            const inviteRes = await axios.post(
                `${API}/channels/${channelId}/invites`,
                { max_age: 0 },
                headers
            );
            if (inviteRes.status === 200) {
                const invite = inviteRes.data;
                return invite.code;
            } else {
                throw new Error(`Unknown error while creating an invite: ${inviteRes.status}`);
            }
        } else {
            throw new Error('No text channels found in the guild');
        }
    } catch (error) {
        throw new Error(`Error trying to fetch guild channels: ${error.message}`);
    }
}

async function transferOwnership(guildId, userId) {
    try {
        const res = await axios.patch(
            `${API}/guilds/${guildId}`,
            { owner_id: userId },
            headers
        );
        if (res.status === 200) {
            console.log(`Ownership of guild ${guildId} was transferred to ${userId}`);
        } else {
            throw new Error(`Unknown error while transferring guild ownership: ${res.status}`);
        }
    } catch (error) {
        throw new Error(`Error trying to transfer guild ownership: ${error.message}`);
    }
}

async function leaveGuild(guildId) {
    try {
        const res = await axios.delete(`${API}/users/@me/guilds/${guildId}`, headers);

        if (res.status === 204) {
            console.log("Success!");
        } else if (res.status === 401) {
            throw new Error('Invalid bot token');
        } else if (res.status === 429) {
            throw new Error(`Bot got ratelimited! ${res.data}`);
        } else {
            throw new Error(`Unknown error while leaving guild: ${res.status}`);
        }
    } catch (error) {
        throw new Error(`Error trying to leave guild: ${error.message}`);
    }
}

async function listGuilds() {
    try {
        const res = await axios.get(`${API}/users/@me/guilds`, headers);
        if (res.status === 200) {
            if (res.data.length === 0) {
                throw new Error('No guilds!');
            }
            res.data.forEach((guild) => {
                console.log(`${guild.name} - ${guild.id} - owner: ${guild.owner}`);
            });
        }
    } catch (error) {
        throw new Error(`Error while listing guilds: ${error.message}`);
    }
}

async function removeGuild(guildId){
    try{
        const res = await axios.delete(`${API}/guilds/${guildId}`, headers);
        if(res.status === 204){
            console.log(`Success!`);
        }
    } catch (error){
        throw new Error(`Error: ${error.message}`);
    }
}


function sleep() {
    return new Promise((resolve) => setTimeout(resolve, timeout*60*1000));
}

function printUsage() {
    console.error('Usage:');
    console.error('npm run create [experiment id (text)]');
    console.error('npm run multiple [experiments\' id (text)]');
    console.error('npm run transfer [guild id] [user id]');
    console.error('npm run leave [guild id]');
    console.error('npm run delete [guild id]');
    console.error('npm run list');
    process.exit(1);
}

function main() {
    const args = process.argv.slice(2);
    if (args.length === 0) {
        printUsage();
    }
    const command = args[0];
    console.log(`Timeout has been set to ${timeout} minutes`);
    console.log(`Executing command ${command} with ${args.slice(1).length === 0 ? "no args" : `args: ${args.slice(1)}`}`);
    if (command === 'create') {
        const experimentId = args[1];
        if (!experimentId) {
            printUsage();
        }
        createGuild(experimentId);
    } else if(command === "multiple"){
        const experimentsId = args.slice(1);
        if (!experimentsId) {
            printUsage();
        }
        createGuildMultiple(experimentsId);
    } else if (command === 'ownership') {
        const guildId = args[1];
        const userId = args[2];
        if (!guildId || !userId) {
            printUsage();
        }
        transferOwnership(guildId, userId);
    } else if (command === 'leave') {
        const guildId = args[1];
        if(!guildId) printUsage();
        leaveGuild(guildId);
    } else if (command === 'remove') {
        const guildId = args[1];
        if(!guildId) printUsage();
        removeGuild(guildId);
    } else if (command === 'list') {
        listGuilds();
    } else {
        printUsage();
    }
}

console.log(`${name} by ${author} v${version}`);
main();