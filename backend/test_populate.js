const mongoose = require("mongoose");
const User = require("./models/User");
const Student = require("./models/Student");

const run = async () => {
    try {
        await mongoose.connect("mongodb://localhost:27017/iaop_db");
        console.log("Connected");

        const unique = Date.now();
        const user = await User.create({
            name: "PopulateTest",
            email: `poptest_${unique}@test.com`,
            password: "hashed",
            role: "student",
            classNumber: "999"
        });
        console.log("User created:", user._id);

        const student = await Student.create({
            user: user._id,
            name: user.name,
            classNumber: "999"
        });
        console.log("Student created:", student._id);

        const found = await Student.findById(student._id).populate("user", "email");
        console.log("Populated User:", found.user);

        // Also try find().populate()
        const foundList = await Student.find({ classNumber: "999" }).populate("user", "email");
        console.log("List Populated User:", foundList[0].user);

        if (found.user && found.user.email) {
            console.log("SUCCESS: Population works.");
        } else {
            console.error("FAILURE: Population failed.");
        }
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
};

run();
