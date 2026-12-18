import { App } from "@slack/bolt";
import { config } from "dotenv";
import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
config();
const HACKATIME_FILE = ".hackatime.json";
type HackatimeData = {
    accessToken: string;
    slackId: string;
    date: string;
    notifiedHours: number;
};
async function loadHackatimeData(): Promise<HackatimeData | null> {
    try {
        return JSON.parse(
            await readFile(HACKATIME_FILE, "utf8")
        ) as HackatimeData
    } catch {
        return null;
    }
}
async function saveHackatimeData(data: HackatimeData) {
    await writeFile(HACKATIME_FILE, JSON.stringify(data, null, 2));
}
function getISTDate(): string {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());
    const get = (type: string) =>
        parts.find(part => part.type === type)?.value ?? "";
    return `${get("year")}-${get("month")}-${get("day")}`;
}
const oauthStates = new Set<string>();
const app = new App({
    customRoutes: [
        {
            path: "/hackatime/login",
            method: ["GET"],
            handler: (req, res) => {
                const clientId = process.env.HACKATIME_CLIENT_ID;
                const redirectUri = process.env.HACKATIME_REDIRECT_URI;
                if (!clientId || !redirectUri) {
                    res.writeHead(500);
                    res.end("Hackatime environment variables are missing.");
                    return;
                }
                const state = randomBytes(32).toString("hex");
                oauthStates.add(state);
                const url = new URL("https://hackatime.hackclub.com/oauth/authorize");
                url.searchParams.set("client_id", clientId);
                url.searchParams.set("redirect_uri", redirectUri);
                url.searchParams.set("response_type", "code");
                url.searchParams.set("state", state);
                res.writeHead(302, { Location: url.toString() });
                res.end();
            }
        },
        {
            path: "/oauth/callback",
            method: ["GET"],
            handler: async (req, res) => {
                try {
                    const url = new URL(req.url ?? "/", "http://localhost");
                    const code = url.searchParams.get("code");
                    const state = url.searchParams.get("state");

                    if (!state || !oauthStates.delete(state) || !code) {
                        res.writeHead(400);
                        res.end("Invalid OAuth state or missing authorization code.");
                        return;
                    }
                    const tokenResponse = await fetch(
                        "https://hackatime.hackclub.com/oauth/token",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/x-www-form-urlencoded"
                            },
                            body: new URLSearchParams({
                                client_id: process.env.HACKATIME_CLIENT_ID!,
                                client_secret: process.env.HACKATIME_CLIENT_SECRET!,
                                code,
                                redirect_uri: process.env.HACKATIME_REDIRECT_URI!,
                                grant_type: "authorization_code"
                            })
                        }
                    );
                    const tokenData = await tokenResponse.json() as {
                        access_token?: string;
                    };
                    if (!tokenResponse.ok || !tokenData.access_token) {
                        throw new Error("Hackatime token exchange failed.");
                    }
                    const profileResponse = await fetch(
                        "https://hackatime.hackclub.com/api/v1/authenticated/me",
                        {
                            headers: {
                                Authorization: `Bearer ${tokenData.access_token}`
                            }
                        }
                    );
                    const profile = await profileResponse.json() as {
                        slack_id?: string;
                    };
                    if (!profileResponse.ok || !profile.slack_id) {
                        throw new Error("Could not retrieve your Hackatime Slack ID.");
                    }
                    const previous = await loadHackatimeData();
                    await saveHackatimeData({
                        accessToken: tokenData.access_token,
                        slackId: profile.slack_id,
                        date: previous?.date ?? "",
                        notifiedHours: previous?.notifiedHours ?? 0
                    });
                    res.writeHead(200, {
                        "Content-Type": "text/plain; charset=utf-8"
                    });
                    res.end("Hackatime connected successfully! You can close this page.");
                } catch (error) {
                    console.error("Hackatime OAuth error:", error);
                    res.writeHead(500);
                    res.end("Hackatime connection failed. Check the bot logs.");
                }
            }
        }
    ],
    token: process.env.SLACK_BOT_TOKEN!,
    signingSecret: process.env.SLACK_SIGNING_SECRET!,
});
(async () => {
    app.event('member_joined_channel', async ({ event, say}) => {
        if (event.channel === process.env.CHANNEL_ID) {
            await say(`Hey <@${event.user}>, thanks for joining but I do recommend you to leave :D This channel is made for krazy experiments that Nemo conducts from time to time and unless you find it fun to be a cute consumer guinea pig you should leave :b`)
        }
    });
    app.message(/youtube lore|nemo's youtube/i, async ({ say }) => {
        await say("Ahem Ahem shoooooo you wanna know how nemo hit so big in youtube world :> well the way he got there was by walking on a road of thorns... Just kidding it was an accident, well not liek that road accident it was just like a matter of luck as nemo says... Just one boring night 3am, it was the month of december 2025 when nemo got struck by a great idea :D what if he challenges himself to make a fully animated game trailer? Well he wasn't struck with the idea outta nowhere, it was because he spent that whole week watching silksong gameplay and trailers (cuz he had a potato lappy that can't run games :D) He went like damm only if I could also make stuff like that then I won't need to go to college and study and do my thing that i will love to :b (fun fact: even after smol success nemo's parents force him to study sad reality for better or for worse). Nemo is a real lazzy guy hence he could've never made it this far if he didn't force his brain to think of it as a challenge to make a full game trailer for a game that doesn't exist, edit the video, make all the stuff and post it on yt in 30 days no more no less :D if he fails well atleast his lil sis will watch it and appreciate it and if he succeeds well he believed he can never succeed lol. SO yeh he grind grinded hard and got it done (https://youtu.be/Q3qJbwExnZE?si=EJLMWlSBjamGZPQO) The views climbed like crazy within a night ig he used all his luck for the year 2026 (naww bro saved a tiny amount of luck that led to him joining hc but yeh bro prolly took loans on luck fs) he became kinda famous ig? his discord server grew (1k members :D) his subscriber count grew and he was happy untill he felt a strange feeling of tension pressure he opened the commment section and was erased from reality after seeing all comments asking for game release date like bro never made a game its a fake trailer of a fake game but yeh moral of the story lots of sucribers = more tension to upload vids to keep up and committing urself to make something tht doesnt even exist bro didnt knew how to code a single line at tht time lol xD. anyways that it do subscriber to him he will really appreciate that :D");
    });
    app.message(/blue bucket lore|bucket lore|nemo's bucket lore/i, async ({ say }) => {
        await say("Oh shooo now you wanna know why nemo draws a blue bucket over his persona my persona and literally everything? well this thing has a lore involving a death of certain someoen rip :sob: Anyways so once when nemo was like 14years old, his mother asked him to go buy a new bucket from local market and gave him 500 inr thats like 5 usd (buckets cost like 1 usd here in my country) so i went and bought a blue bucket that was like smoller than usual bucket size for the price of 3 usd aka 300 inr and then my mum frikin started killing me and asked me to return it and he went but that shopkeeper wouldn't return so then he was punished to use tht bucket to bath and never allowed to use shower :sonnn: yeh this is true he used it for like 3 yrs and when he was 17 his mom threw the bucket away during a festival when we clean our house... she threw it away without asking me and that time nemo was lowkey attached with that bucket lol so yeh RIP bucket he will be remembered hence he draws it everywhere :3 cute righttt?")
    });
    const games = [
        {
            name: "Nemo Loves Clicks",
            description: "The 1st game Nemo made, its Cookie Clicker but you gotta touch Silly Goober Nemos :3",
            url: "https://nemo-loves-clicks.vercel.app/",
            image: "https://hackclub.enterprise.slack.com/files/U0B7PE0FJ93/F0CTZL1GX2A/image.png"
        },
        {
            name: "How Many Ping Pong Balls Are Enough Ping Pong Balls?",
            description: "The latest game made by nemo and also the first gud complete game nemo made for a jam (MFG Gambler's Jam by Jame Gam YSWS and RetroCow). Its a bullet hell where u min max on ping pong ball related upgrades :D its lore doesn't make sense right now because the end boss didn't make it into the game ;-;",
            url: "https://nemo-someone.itch.io/how-many-ping-pong-balls-are-enough-ping-pong-balls",
            image: "https://hackclub.enterprise.slack.com/files/U0B7PE0FJ93/F0CUW1HCT6C/image.png"
        }
    ];
    app.command('/randomgame', async ({ ack, respond }) => {
        await ack();
        const game = games[Math.floor(Math.random() * games.length)];
        if (!game) {
            await respond("No games available right now!");
            return;
        }
        await respond({
            response_type: "in_channel",
            text: `Random game: ${game.name}`,
            blocks: [
                {
                    type: "section",
                    text: {
                        type: "mrkdwn",
                        text: `*${game.name}*\n${game.description}`
                    }
                },
                {
                    type: "image",
                    image_url: game.image,
                    alt_text: game.name
                },
                {
                    type: "actions",
                    elements: [
                        {
                            type: "button",
                            text: {
                                type: "plain_text",
                                text: "PLAY NOW"
                            },
                            url: game.url,
                            style: "primary"
                        }
                    ]
                }
            ]
        });
    });
    let checkingHackatime = false;
    const checkHackatimeTime = async () => {
        if (checkingHackatime) return;
        checkingHackatime = true;
        try {
            const data = await loadHackatimeData();
            if (!data) return;
            const today = getISTDate();
            const response = await fetch(
                `https://hackatime.hackclub.com/api/v1/authenticated/hours?${new URLSearchParams({
                    start_date: today,
                    end_date: today
                })}`,
                {
                    headers: {
                        Authorization: `Bearer ${data.accessToken}`
                    }
                }
            );
            if (!response.ok) {
                throw new Error(`Hackatime API returned ${response.status}`);
            }
            const result = await response.json() as {
                total_seconds: number;
            };
            if (data.date !== today) {
                data.date = today;
                data.notifiedHours = 0;
            }
            const completedHours = Math.floor(result.total_seconds / 3600);
            while (data.notifiedHours < completedHours) {
                const milestone = data.notifiedHours + 1;
                await app.client.chat.postMessage({
                    channel: process.env.CHANNEL_ID!,
                    text: `<@${data.slackId}> you've completed ${milestone} hour${milestone === 1 ? "" : "s"} of coding today! :hourglass_flowing_sand:`
                });
                data.notifiedHours = milestone;
                await saveHackatimeData(data);
            }
        } catch (error) {
            console.error("Hackatime tracking error:", error);
        } finally {
            checkingHackatime = false;
        }
    };
    void checkHackatimeTime();
    setInterval(() => void checkHackatimeTime(), 60_000);
    await app.start(process.env.PORT || 3000);
    app.logger.info('Clankers heart beats yet again :b');
})();
