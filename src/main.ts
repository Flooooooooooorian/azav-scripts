import {type AxiosRequestConfig} from "axios";
import axios from "axios";
import wdSessions from "./wd-sessions.json" with {type: "json"};
import javaSessions from "./java-sessions.json" with {type: "json"};
import awdSessions from "./awd-sessions.json" with {type: "json"};
import fssdSessions from "./fssd-sessions.json" with {type: "json"};

const programIdWD = "68771e37-dbaa-4683-bf2a-62e59d902dab"
const programIdJava = "edf47a02-7422-45aa-ab50-00dfc324536b"
const programIdAWD = "716e482f-ce3c-45ab-827f-8152fb8e37cc"
const programIdFSSD = "15fc2f83-9fb6-4f3b-99a1-8c3e6fdb27af";

const apiKey = "Bearer <>"

const webCoachIds = [
    "ee0dd5aa-852e-4f2a-852f-53b069d7cdca",
    "11536749-3622-40ec-8275-29e7566ca98a",
    "cb9cc705-239f-4f19-9205-7f85dc422684",
    "0a0a25a6-6f41-412e-aadd-bbbecdb5db69",
    "e5adac76-1c01-4a1d-a397-20c0643a9f23"
]

async function createSession(sessionTitle: string, sessionDescription: string, programId: string) {

    const requestBody = {
        "operationName": "createProgramTopic",
        "query": "mutation createProgramTopic($data: ProgramTopicInput!) {\n  createProgramTopic(data: $data) {\n    messages {\n      code\n      field\n      message\n      __typename\n    }\n    successful\n    result {\n      ...ProgramTopicFull\n      __typename\n    }\n    __typename\n  }\n}\nfragment ProgramTopicFull on ProgramTopic {\n  id\n  title\n  description\n  rank\n  lecturers {\n    id\n    ...UserLink\n    __typename\n  }\n  units {\n    id\n    lessons\n    title\n    description\n    rank\n    __typename\n  }\n  __typename\n}\nfragment UserLink on User {\n  id\n  firstName\n  lastName\n  gender\n  salutation\n  roles\n  email\n  groups {\n    id\n    name\n    __typename\n  }\n  __typename\n}",
        "variables": {
            "data": {
                "description": sessionDescription,
                "lecturers": webCoachIds,
                "programId": programId,
                "title": sessionTitle
            }
        }
    }

    const requestConfig: AxiosRequestConfig = {

        headers: {
            authorization: apiKey,
            Referer: "https://neuefische.app.azav-pilot.de/",
            Origin: "https://neuefische.app.azav-pilot.de",
            "content-type": "application/json",
        }
    }

    try {
        const response = await axios.post("https://api.azav-pilot.de/api", requestBody, requestConfig);
        console.log("Session created successfully:", sessionTitle);


        console.log(response?.data.data.createProgramTopic.result.id)
        await createSessionTopics(
            response?.data.data.createProgramTopic.result.id,
            [
                {
                    title: `Lecture`,
                    description: `${sessionTitle} Lecture`,
                    amountUEinMinutes: 90
                },
                {
                    title: "Exercise",
                    description: `${sessionTitle} Exercise`,
                    amountUEinMinutes: 135
                },
                {
                    title: "Recap",
                    description: `${sessionTitle} Recap`,
                    amountUEinMinutes: 45
                }]
        )

        return response;
    } catch (e) {
        console.error("Error creating session:", sessionTitle);
        console.error(e)
    }
}

async function createSessions(programId: string, sessions: { "name": string, "description": string }[]) {
    const sessionData = []

    for (let i = 0; i < sessions.length; i++) {
        const response = await createSession(sessions[i].name, sessions[i].description, programId);
        sessionData.push({
            ...sessions[i],
            id: response?.data.data.createProgramTopic.result.id
        });
        // To avoid hitting rate limits, add a delay here
        await sleep(1000)
    }

    return sessionData;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function createSessionTopics(sessionId: string, topics: {
    title: string;
    description: string,
    amountUEinMinutes: number
}[] = [{title: "Lecture", description: "Lecture", amountUEinMinutes: 90}, {
    title: "Exercise",
    description: "Exercise",
    amountUEinMinutes: 135
}, {title: "Recap", description: "Recap", amountUEinMinutes: 45},]) {

    for (let i = 0; i < topics.length; i++) {
        const requestBody = {
            "operationName": "createProgramUnit",
            "query": "mutation createProgramUnit($data: ProgramUnitInput!) {\n  createProgramUnit(data: $data) {\n    messages {\n      code\n      field\n      message\n      __typename\n    }\n    successful\n    result {\n      id\n      title\n      description\n      lessons\n      rank\n      __typename\n    }\n    __typename\n  }\n}",
            "variables": {
                "data": {
                    "description": topics[i].description,
                    "lessons": topics[i].amountUEinMinutes,
                    "programTopicId": sessionId,
                    "title": topics[i].title
                }
            }
        }

        const requestConfig: AxiosRequestConfig = {
            headers: {
                authorization: apiKey,
                Referer: "https://neuefische.app.azav-pilot.de/",
                Origin: "https://neuefische.app.azav-pilot.de",
                "content-type": "application/json",
            }
        }

        await axios.post("https://api.azav-pilot.de/api", requestBody, requestConfig)
            .then((response) => {
                    console.log("Topic created successfully:", topics[i].title);
                    return response
                }
            )
            .catch(() => {
                    console.error("Error creating session:", topics[i].title);
                }
            );

        await sleep(1000)
    }
}

async function deleteSession(sessionId: string) {
    const requestBody = {
        "operationName": "deleteProgramTopic",
        "query": "mutation deleteProgramTopic($id: ID!) {\n  deleteProgramTopic(id: $id)\n}",
        "variables": {
            "id": sessionId
        }
    }

    const requestConfig: AxiosRequestConfig = {
        headers: {
            authorization: apiKey,
            Referer: "https://neuefische.app.azav-pilot.de/",
            Origin: "https://neuefische.app.azav-pilot.de",
            "content-type": "application/json",
        }
    }

    try {
        const response = await axios.post("https://api.azav-pilot.de/api", requestBody, requestConfig);
        console.log("Session deleted successfully:", sessionId);
        return response;
    } catch (e) {
        console.error("Error deleting session:", sessionId);
        console.error(e)
    }
}

async function getProgram(programId: string) {
    const requestBody = {
        "operationName": "ProgramCurriculum",
        "query": "query ProgramCurriculum($programId: ID!) {\n  programCurriculum(programId: $programId) {\n    program {\n      programId\n      programTitle\n      programSlug\n      programMinutesPerLesson\n      topics {\n        id\n        ...ProgramTopicFull\n        __typename\n      }\n      __typename\n    }\n    modules {\n      programId\n      programTitle\n      programSlug\n      programMinutesPerLesson\n      topics {\n        id\n        ...ProgramTopicFull\n        __typename\n      }\n      __typename\n    }\n    __typename\n  }\n}\nfragment ProgramTopicFull on ProgramTopic {\n  id\n  title\n  description\n  rank\n  lecturers {\n    id\n    ...UserLink\n    __typename\n  }\n  units {\n    id\n    lessons\n    title\n    description\n    rank\n    __typename\n  }\n  __typename\n}\nfragment UserLink on User {\n  id\n  firstName\n  lastName\n  gender\n  salutation\n  roles\n  email\n  groups {\n    id\n    name\n    __typename\n  }\n  __typename\n}",
        "variables": {
            "programId": programId
        }
    }

    const requestConfig: AxiosRequestConfig = {
        headers: {
            authorization: apiKey,
            Referer: "https://neuefische.app.azav-pilot.de/",
            Origin: "https://neuefische.app.azav-pilot.de",
            "content-type": "application/json",
        }
    }

    try {
        const response = await axios.post("https://api.azav-pilot.de/api", requestBody, requestConfig);
        console.log("Program loaded successfully:", programId);
        return response;
    } catch {
        console.error("Error loading program:", programId);
    }
}

// DELETE SESSIONS
// const programResponse = await getProgram(programIdFSSD)
// console.log(programResponse.data.data.programCurriculum.program.topics)
// for (let i = 0; i < programResponse.data.data.programCurriculum.program.topics.length; i++) {
//    await deleteSession(programResponse.data.data.programCurriculum.program.topics[i].id);
//    await sleep(1000)
// }


//CREATE SESSIONS
await createSessions(programIdFSSD, fssdSessions)
// await createSessions(programIdFSSD, awdSessions)
