import {
	S3Client,
	ListObjectsV2Command,
	ListObjectVersionsCommand,
	DeleteObjectsCommand,
	ListMultipartUploadsCommand,
	AbortMultipartUploadCommand
} from '@aws-sdk/client-s3';

const required = (name) => {
	const value = process.env[name];
	if (!value || value.trim() === '') {
		throw new Error(`Missing required environment variable: ${name}`);
	}
	return value;
};

const s3 = new S3Client({
	endpoint: required('S3_ENDPOINT'),
	region: process.env.S3_REGION?.trim() || 'fsn1',
	credentials: {
		accessKeyId: required('S3_ACCESS_KEY'),
		secretAccessKey: required('S3_SECRET_KEY')
	},
	forcePathStyle: true
});

const BUCKET = required('S3_BUCKET');

async function listAllVersions() {
	const all = [];
	let token;
	do {
		const result = await s3.send(
			new ListObjectVersionsCommand({ Bucket: BUCKET, KeyMarker: token ?? undefined })
		);
		for (const v of result.Versions ?? []) {
			all.push({ Key: v.Key, VersionId: v.VersionId });
		}
		for (const m of result.DeleteMarkers ?? []) {
			all.push({ Key: m.Key, VersionId: m.VersionId });
		}
		token = result.NextKeyMarker;
	} while (token);
	return all;
}

async function listAllObjects() {
	const all = [];
	let token;
	do {
		const result = await s3.send(
			new ListObjectsV2Command({ Bucket: BUCKET, ContinuationToken: token ?? undefined })
		);
		for (const obj of result.Contents ?? []) {
			all.push({ Key: obj.Key, VersionId: undefined });
		}
		token = result.IsTruncated ? result.NextContinuationToken : undefined;
	} while (token);
	return all;
}

async function listMultipartUploads() {
	const all = [];
	let token;
	do {
		const result = await s3.send(
			new ListMultipartUploadsCommand({ Bucket: BUCKET, KeyMarker: token ?? undefined })
		);
		for (const u of result.Uploads ?? []) {
			all.push({ Key: u.Key, UploadId: u.UploadId });
		}
		token = result.IsTruncated ? result.NextKeyMarker : undefined;
	} while (token);
	return all;
}

async function deleteObjects(objects) {
	for (let i = 0; i < objects.length; i += 1000) {
		const batch = objects.slice(i, i + 1000);
		await s3.send(
			new DeleteObjectsCommand({
				Bucket: BUCKET,
				Delete: {
					Objects: batch.map((o) => ({ Key: o.Key, VersionId: o.VersionId }))
				}
			})
		);
	}
}

async function abortUploads(uploads) {
	for (const u of uploads) {
		await s3.send(
			new AbortMultipartUploadCommand({
				Bucket: BUCKET,
				Key: u.Key,
				UploadId: u.UploadId
			})
		);
	}
}

async function main() {
	const objects = await listAllVersions();
	const multipart = await listMultipartUploads();
	const count = objects.length + multipart.length;

	if (count === 0) {
		console.log(`Bucket "${BUCKET}" is already empty.`);
		return;
	}

	console.log(
		`Will permanently delete ${objects.length} object(s)/version(s) and abort ${multipart.length} multipart upload(s) from "${BUCKET}".`
	);

	if (!process.argv.includes('--yes')) {
		console.log('Type "DELETE" to confirm:');
		process.stdin.resume();
		const answer = await new Promise((resolve) => {
			process.stdin.once('data', (data) => resolve(data.toString().trim()));
		});
		if (answer !== 'DELETE') {
			console.log('Aborted.');
			return;
		}
	}

	await deleteObjects(objects);
	await abortUploads(multipart);
	console.log(`Done. Deleted ${objects.length} object(s) and aborted ${multipart.length} upload(s).`);
}

main().catch((err) => {
	console.error(`Failed: ${err.message}`);
	process.exit(1);
});
