const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const dbDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir);
}

class JsonModel {
    constructor(modelName) {
        this.modelName = modelName;
        this.filePath = path.join(dbDir, `${modelName.toLowerCase()}s.json`);
        this.initFile();
    }

    initFile() {
        if (!fs.existsSync(this.filePath)) {
            fs.writeFileSync(this.filePath, JSON.stringify([]));
        }
    }

    readData() {
        try {
            const data = fs.readFileSync(this.filePath, 'utf8');
            return JSON.parse(data);
        } catch {
            return [];
        }
    }

    writeData(data) {
        fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2));
    }

    // Mimic Sequelize methods
    async findAll(options = {}) {
        let data = this.readData();
        if (options.where) {
            data = data.filter(item => {
                let match = true;
                for (const key in options.where) {
                    const expected = options.where[key];
                    if (typeof expected === 'object' && expected[Symbol.for('like')]) {
                        const regex = new RegExp(expected[Symbol.for('like')].replace(/%/g, '.*'), 'i');
                        if (!regex.test(item[key])) match = false;
                    } else {
                        if (item[key] !== expected) match = false;
                    }
                }
                return match;
            });
        }

        // Quick relationship mock for CartItem include: [Product]
        if (options.include && this.modelName === 'CartItem') {
            const ProductModel = new JsonModel('Product');
            const products = ProductModel.readData();
            data = data.map(item => {
                item.Product = products.find(p => p.id === item.ProductId);
                return item;
            });
        }

        // Return instances with .save() and .destroy() methods
        return data.map(item => this.wrapInstance(item));
    }

    async findOne(options = {}) {
        const data = await this.findAll(options);
        return data.length > 0 ? data[0] : null;
    }

    async findByPk(id) {
        return this.findOne({ where: { id } });
    }

    async create(data) {
        const records = this.readData();
        const newRecord = { id: data.id || uuidv4(), ...data };
        records.push(newRecord);
        this.writeData(records);
        return this.wrapInstance(newRecord);
    }

    async destroy(options = {}) {
        let records = this.readData();
        const initialLength = records.length;

        if (options.where) {
            records = records.filter(item => {
                let match = true;
                for (const key in options.where) {
                    if (item[key] !== options.where[key]) match = false;
                }
                // if match is true, we want to exclude it (filter returns items to KEEP)
                return !match;
            });
            this.writeData(records);
        }
        return initialLength - records.length;
    }

    wrapInstance(data) {
        const instance = { ...data };
        instance.save = async () => {
            const records = this.readData();
            const index = records.findIndex(r => r.id === instance.id);

            const saveData = { ...instance };
            delete saveData.save;
            delete saveData.destroy;
            if (saveData.Product) delete saveData.Product; // don't save included models

            if (index !== -1) {
                records[index] = saveData;
            } else {
                records.push(saveData);
            }
            this.writeData(records);
            return instance;
        };
        instance.destroy = async () => {
            let records = this.readData();
            records = records.filter(r => r.id !== instance.id);
            this.writeData(records);
        };
        return instance;
    }
}

// Op Mimic for LIKE queries
const Op = {
    like: Symbol.for('like')
};

module.exports = { JsonModel, Op };
