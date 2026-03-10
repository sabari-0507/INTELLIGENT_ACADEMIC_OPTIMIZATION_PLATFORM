const axios = require("axios");

const BASE_URL = "http://localhost:5000/api";

const uniqueId = Date.now();
const teacherEmail = `teacher_${uniqueId}@test.com`;
const studentAEmail = `studentA_${uniqueId}@test.com`;
const studentBEmail = `studentB_${uniqueId}@test.com`;

async function verify() {
    try {
        console.log("1. Registering Teacher (Class 203)...");
        await axios.post(`${BASE_URL}/auth/register`, {
            name: "Teacher 203",
            email: teacherEmail,
            password: "password123",
            role: "teacher",
            classNumber: "203",
            subject: "Math"
        });
        console.log("   -> Teacher Registered");

        console.log("2. Registering Student A (Class 203)...");
        await axios.post(`${BASE_URL}/auth/register`, {
            name: "Student A",
            email: studentAEmail,
            password: "password123",
            role: "student",
            classNumber: "203"
        });
        console.log("   -> Student A Registered");

        console.log("3. Registering Student B (Class 204)...");
        await axios.post(`${BASE_URL}/auth/register`, {
            name: "Student B",
            email: studentBEmail,
            password: "password123",
            role: "student",
            classNumber: "204"
        });
        console.log("   -> Student B Registered");

        console.log("4. Logging in as Teacher...");
        const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
            email: teacherEmail,
            password: "password123"
        });
        const token = loginRes.data.token;
        console.log("   -> Teacher Logged In");

        console.log("5. Fetching Student Stats...");
        const statsRes = await axios.get(`${BASE_URL}/teachers/student-stats`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const students = statsRes.data;

        console.log(`   -> Fetched ${students.length} students`);
        // Log returned students
        console.log("   -> Returned Students:", JSON.stringify(students.map(s => ({ name: s.name, email: s.email })), null, 2));

        const studentAName = students.find(s => s.email === studentAEmail);
        const studentBName = students.find(s => s.email === studentBEmail);

        if (studentAName && !studentBName) {
            console.log("SUCCESS: Teacher sees Student A (Same Class) but NOT Student B (Diff Class).");
        } else {
            console.error("FAILURE:");
            if (!studentAName) console.error("   - Missing Student A (Should be visible)");
            if (studentBName) console.error("   - Visible Student B (Should be hidden)");
            process.exit(1);
        }

    } catch (err) {
        console.error("ERROR:", err.response ? err.response.data : err.message);
        process.exit(1);
    }
}

verify();
