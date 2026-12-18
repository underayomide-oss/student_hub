'use strict';
// Tiny JSON-file store. Good enough for development; swap for a real database later.
const fs = require('node:fs');
const path = require('node:path');

class Store {
  constructor(file) {
    this.file = file;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.data = { users: [], records: {} };
    if (fs.existsSync(file)) {
      this.data = JSON.parse(fs.readFileSync(file, 'utf8'));
    }
  }

  save() {
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file); // atomic replace so a crash cannot corrupt the file
  }

  findUserByEmail(email) {
    return this.data.users.find((u) => u.email === email.toLowerCase());
  }

  findUserByStudentId(studentId) {
    return this.data.users.find((u) => u.studentId.toLowerCase() === studentId.toLowerCase());
  }

  findUserById(id) {
    return this.data.users.find((u) => u.id === id);
  }

  addUser(user, records) {
    this.data.users.push(user);
    this.data.records[user.id] = records;
    this.save();
  }

  records(userId) {
    return this.data.records[userId] || { courses: [], assignments: [], schedule: [] };
  }
}

module.exports = { Store };
