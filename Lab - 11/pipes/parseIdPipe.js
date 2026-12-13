const { BadRequestException } = require('../common/exceptions');

// Turns the raw :id URL segment into a usable id (decodes it, rejects malformed values).
class ParseIdPipe {
    transform(value) {
        let id;

        try {
            id = decodeURIComponent(value);
        } catch (error) {
            throw new BadRequestException('Invalid URL encoding');
        }

        if (!id) throw new BadRequestException('Invalid id');

        return id;
    }
}

module.exports = ParseIdPipe;
